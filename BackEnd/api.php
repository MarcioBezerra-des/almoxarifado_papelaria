<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Tratar requisições OPTIONS (preflight)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../DataBase/db.php';

class MaterialAPI {
    private $db;
    private $conn;

    public function __construct() {
        $this->db = new Database();
        $this->conn = $this->db->getConnection();
    }

    public function handleRequest() {
        $method = $_SERVER['REQUEST_METHOD'];
        $path = $_SERVER['PATH_INFO'] ?? '';
        
        switch ($method) {
            case 'GET':
                if ($path === '' || $path === '/') {
                    $this->getAllMateriais();
                } elseif (preg_match('/\/(\d+)\/historico/', $path, $matches)) {
                    $this->getMaterialHistorico($matches[1]);
                } else {
                    $id = intval(substr($path, 1));
                    $this->getMaterial($id);
                }
                break;
                
            case 'POST':
                $this->createMaterial();
                break;
                
            case 'PUT':
                $id = intval(substr($path, 1));
                $this->updateMaterial($id);
                break;
                
            case 'DELETE':
                $id = intval(substr($path, 1));
                $this->deleteMaterial($id);
                break;
                
            default:
                $this->sendResponse(405, ['error' => 'Método não permitido']);
        }
    }

    private function getAllMateriais() {
        try {
            $stmt = $this->conn->prepare("SELECT * FROM materiais ORDER BY nome");
            $stmt->execute();
            $materiais = $stmt->fetchAll();
            
            $this->sendResponse(200, $materiais);
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => 'Erro ao buscar materiais: ' . $e->getMessage()]);
        }
    }

    private function getMaterial($id) {
        try {
            $stmt = $this->conn->prepare("SELECT * FROM materiais WHERE id = ?");
            $stmt->execute([$id]);
            $material = $stmt->fetch();
            
            if ($material) {
                $this->sendResponse(200, $material);
            } else {
                $this->sendResponse(404, ['error' => 'Material não encontrado']);
            }
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => 'Erro ao buscar material: ' . $e->getMessage()]);
        }
    }

    private function createMaterial() {
        try {
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$input || !isset($input['nome']) || !isset($input['quantidade']) || !isset($input['valor'])) {
                $this->sendResponse(400, ['error' => 'Dados inválidos']);
                return;
            }

            // Iniciar transação
            $this->conn->beginTransaction();

            try {
                // Verificar se já existe material com o mesmo nome (case insensitive)
                $stmt = $this->conn->prepare("SELECT id, quantidade, valor_compra FROM materiais WHERE LOWER(nome) = LOWER(?)");
                $stmt->execute([$input['nome']]);
                $existing = $stmt->fetch(PDO::FETCH_ASSOC);

                $quantidade = intval($input['quantidade']);
                $valor_unitario = floatval($input['valor']);
                $valor_total = $quantidade * $valor_unitario;

                if ($existing) {
                    // Material já existe - consolidar dados
                    $material_id = $existing['id'];
                    $nova_quantidade = $existing['quantidade'] + $quantidade;
                    
                    // Calcular valor médio ponderado
                    $valor_atual_total = $existing['quantidade'] * $existing['valor_compra'];
                    $valor_novo_total = $quantidade * $valor_unitario;
                    $valor_medio = ($valor_atual_total + $valor_novo_total) / $nova_quantidade;

                    // Atualizar material existente
                    $stmt = $this->conn->prepare("
                        UPDATE materiais 
                        SET quantidade = ?, valor_compra = ?, data_atualizacao = NOW() 
                        WHERE id = ?
                    ");
                    $stmt->execute([$nova_quantidade, $valor_medio, $material_id]);

                    $observacao = "Consolidação de estoque - Adicionado {$quantidade} unidades";
                } else {
                    // Material novo - criar registro
                    $stmt = $this->conn->prepare("INSERT INTO materiais (nome, quantidade, valor_compra) VALUES (?, ?, ?)");
                    $stmt->execute([
                        $input['nome'],
                        $quantidade,
                        $valor_unitario
                    ]);

                    $material_id = $this->conn->lastInsertId();
                    $observacao = 'Cadastro inicial do material';
                }

                // Registrar movimentação de entrada
                $stmt = $this->conn->prepare("
                    INSERT INTO movimentacoes (material_id, tipo, quantidade, valor_unitario, valor_total, observacao) 
                    VALUES (?, 'entrada', ?, ?, ?, ?)
                ");
                
                $stmt->execute([
                    $material_id, $quantidade, $valor_unitario, $valor_total, $observacao
                ]);

                $this->conn->commit();
            } catch (Exception $e) {
                $this->conn->rollback();
                throw $e;
            }

            // Retornar o material (seja novo ou consolidado)
            $this->getMaterial($material_id);
            
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => 'Erro ao criar material: ' . $e->getMessage()]);
        }
    }

    private function updateMaterial($id) {
        try {
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$input || !isset($input['nome']) || !isset($input['quantidade']) || !isset($input['valor'])) {
                $this->sendResponse(400, ['error' => 'Dados inválidos']);
                return;
            }

            // Verificar material atual para comparar quantidades
            $stmt = $this->conn->prepare("SELECT * FROM materiais WHERE id = ?");
            $stmt->execute([$id]);
            $material_atual = $stmt->fetch();

            if (!$material_atual) {
                $this->sendResponse(404, ['error' => 'Material não encontrado']);
                return;
            }

            $this->conn->beginTransaction();

            try {
                $stmt = $this->conn->prepare("UPDATE materiais SET nome = ?, quantidade = ?, valor_compra = ? WHERE id = ?");
                $stmt->execute([
                    $input['nome'],
                    intval($input['quantidade']),
                    floatval($input['valor']),
                    $id
                ]);

                // Se a quantidade mudou, registrar movimentação
                $quantidade_nova = intval($input['quantidade']);
                $quantidade_antiga = intval($material_atual['quantidade']);
                $diferenca = $quantidade_nova - $quantidade_antiga;

                if ($diferenca != 0) {
                    $tipo = $diferenca > 0 ? 'entrada' : 'saida';
                    $quantidade_mov = abs($diferenca);
                    $valor_unitario = floatval($input['valor']);
                    $valor_total = $quantidade_mov * $valor_unitario;
                    $observacao = $diferenca > 0 ? 'Ajuste de estoque - Entrada' : 'Ajuste de estoque - Saída';

                    $stmt = $this->conn->prepare("
                        INSERT INTO movimentacoes (material_id, tipo, quantidade, valor_unitario, valor_total, observacao) 
                        VALUES (?, ?, ?, ?, ?, ?)
                    ");
                    $stmt->execute([
                        $id, $tipo, $quantidade_mov, $valor_unitario, $valor_total, $observacao
                    ]);
                }

                $this->conn->commit();
            } catch (Exception $e) {
                $this->conn->rollback();
                throw $e;
            }

            if ($stmt->rowCount() > 0) {
                $this->getMaterial($id);
            } else {
                $this->sendResponse(404, ['error' => 'Material não encontrado']);
            }
            
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => 'Erro ao atualizar material: ' . $e->getMessage()]);
        }
    }

    private function deleteMaterial($id) {
        try {
            $stmt = $this->conn->prepare("DELETE FROM materiais WHERE id = ?");
            $stmt->execute([$id]);

            if ($stmt->rowCount() > 0) {
                $this->sendResponse(200, ['message' => 'Material excluído com sucesso']);
            } else {
                $this->sendResponse(404, ['error' => 'Material não encontrado']);
            }
            
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => 'Erro ao excluir material: ' . $e->getMessage()]);
        }
    }

    private function getMaterialHistorico($id) {
        try {
            // Primeiro verificar se o material existe
            $stmt = $this->conn->prepare("SELECT nome FROM materiais WHERE id = ?");
            $stmt->execute([$id]);
            $material = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$material) {
                $this->sendResponse(404, ['error' => 'Material não encontrado']);
                return;
            }

            // Buscar histórico de movimentações
            $stmt = $this->conn->prepare("
                SELECT 
                    m.id,
                    m.tipo,
                    m.quantidade,
                    m.valor_unitario,
                    m.valor_total,
                    m.observacao,
                    m.data_movimentacao,
                    mat.nome as material_nome
                FROM movimentacoes m
                JOIN materiais mat ON m.material_id = mat.id
                WHERE m.material_id = ?
                ORDER BY m.data_movimentacao DESC
            ");
            $stmt->execute([$id]);
            $movimentacoes = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Buscar vendas relacionadas
            $stmt = $this->conn->prepare("
                SELECT 
                    v.id,
                    v.quantidade,
                    v.valor_unitario_venda,
                    v.valor_total_venda,
                    v.lucro_total,
                    v.data_venda,
                    'venda' as tipo
                FROM vendas v
                WHERE v.material_id = ?
                ORDER BY v.data_venda DESC
            ");
            $stmt->execute([$id]);
            $vendas = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $historico = [
                'material' => $material,
                'movimentacoes' => $movimentacoes,
                'vendas' => $vendas,
                'total_entradas' => array_sum(array_column(array_filter($movimentacoes, fn($m) => $m['tipo'] === 'entrada'), 'quantidade')),
                'total_saidas' => array_sum(array_column($vendas, 'quantidade'))
            ];

            $this->sendResponse(200, $historico);
            
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => 'Erro ao buscar histórico: ' . $e->getMessage()]);
        }
    }

    private function sendResponse($code, $data) {
        http_response_code($code);
        echo json_encode($data);
    }
}

$api = new MaterialAPI();
$api->handleRequest();
?>