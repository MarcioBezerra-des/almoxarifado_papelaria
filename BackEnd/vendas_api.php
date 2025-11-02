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

class VendasAPI {
    private $db;
    private $conn;

    public function __construct() {
        $this->db = new Database();
        $this->conn = $this->db->getConnection();
    }

    public function handleRequest() {
        $method = $_SERVER['REQUEST_METHOD'];
        $path = $_SERVER['PATH_INFO'] ?? '';
        $segments = explode('/', trim($path, '/'));
        
        switch ($method) {
            case 'GET':
                if (empty($segments[0])) {
                    $this->getAllVendas();
                } elseif ($segments[0] === 'movimentacoes') {
                    if (isset($segments[1]) && is_numeric($segments[1])) {
                        $this->getMovimentacoesByMaterial($segments[1]);
                    } else {
                        $this->getAllMovimentacoes();
                    }
                } elseif ($segments[0] === 'dashboard') {
                    $this->getDashboardData();
                } elseif (is_numeric($segments[0])) {
                    $this->getVenda($segments[0]);
                }
                break;
                
            case 'POST':
                if (empty($segments[0])) {
                    $this->createVenda();
                }
                break;
                
            default:
                $this->sendResponse(405, ['error' => 'Método não permitido']);
        }
    }

    private function getAllVendas() {
        try {
            $stmt = $this->conn->prepare("
                SELECT v.*, m.nome as material_nome 
                FROM vendas v 
                JOIN materiais m ON v.material_id = m.id 
                ORDER BY v.data_venda DESC
            ");
            $stmt->execute();
            $vendas = $stmt->fetchAll();
            
            $this->sendResponse(200, $vendas);
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => 'Erro ao buscar vendas: ' . $e->getMessage()]);
        }
    }

    private function getVenda($id) {
        try {
            $stmt = $this->conn->prepare("
                SELECT v.*, m.nome as material_nome 
                FROM vendas v 
                JOIN materiais m ON v.material_id = m.id 
                WHERE v.id = ?
            ");
            $stmt->execute([$id]);
            $venda = $stmt->fetch();
            
            if ($venda) {
                $this->sendResponse(200, $venda);
            } else {
                $this->sendResponse(404, ['error' => 'Venda não encontrada']);
            }
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => 'Erro ao buscar venda: ' . $e->getMessage()]);
        }
    }

    private function getAllMovimentacoes() {
        try {
            $stmt = $this->conn->prepare("
                SELECT mov.*, m.nome as material_nome 
                FROM movimentacoes mov 
                JOIN materiais m ON mov.material_id = m.id 
                ORDER BY mov.data_movimentacao DESC
            ");
            $stmt->execute();
            $movimentacoes = $stmt->fetchAll();
            
            $this->sendResponse(200, $movimentacoes);
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => 'Erro ao buscar movimentações: ' . $e->getMessage()]);
        }
    }

    private function getMovimentacoesByMaterial($materialId) {
        try {
            $stmt = $this->conn->prepare("
                SELECT mov.*, m.nome as material_nome 
                FROM movimentacoes mov 
                JOIN materiais m ON mov.material_id = m.id 
                WHERE mov.material_id = ?
                ORDER BY mov.data_movimentacao DESC
            ");
            $stmt->execute([$materialId]);
            $movimentacoes = $stmt->fetchAll();
            
            $this->sendResponse(200, $movimentacoes);
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => 'Erro ao buscar movimentações: ' . $e->getMessage()]);
        }
    }

    private function getDashboardData() {
        try {
            // Vendas totais
            $stmt = $this->conn->prepare("
                SELECT 
                    COUNT(*) as total_vendas,
                    SUM(quantidade) as total_itens_vendidos,
                    SUM(valor_total_venda) as receita_total,
                    SUM(lucro_total) as lucro_total,
                    AVG(lucro_unitario) as margem_media
                FROM vendas
            ");
            $stmt->execute();
            $vendas_stats = $stmt->fetch();

            // Top 5 produtos mais vendidos
            $stmt = $this->conn->prepare("
                SELECT 
                    m.nome,
                    SUM(v.quantidade) as total_vendido,
                    SUM(v.valor_total_venda) as receita,
                    SUM(v.lucro_total) as lucro
                FROM vendas v
                JOIN materiais m ON v.material_id = m.id
                GROUP BY v.material_id, m.nome
                ORDER BY total_vendido DESC
                LIMIT 5
            ");
            $stmt->execute();
            $top_produtos = $stmt->fetchAll();

            // Vendas por dia (últimos 30 dias)
            $stmt = $this->conn->prepare("
                SELECT 
                    DATE(data_venda) as data,
                    COUNT(*) as vendas,
                    SUM(valor_total_venda) as receita,
                    SUM(lucro_total) as lucro
                FROM vendas 
                WHERE data_venda >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                GROUP BY DATE(data_venda)
                ORDER BY data DESC
            ");
            $stmt->execute();
            $vendas_diarias = $stmt->fetchAll();

            // Estoque atual
            $stmt = $this->conn->prepare("
                SELECT 
                    COUNT(*) as total_materiais,
                    SUM(quantidade) as total_itens_estoque,
                    SUM(quantidade * valor_compra) as valor_total_estoque
                FROM materiais
            ");
            $stmt->execute();
            $estoque_stats = $stmt->fetch();

            $dashboard = [
                'vendas' => $vendas_stats,
                'estoque' => $estoque_stats,
                'top_produtos' => $top_produtos,
                'vendas_diarias' => $vendas_diarias
            ];

            $this->sendResponse(200, $dashboard);
        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => 'Erro ao buscar dados do dashboard: ' . $e->getMessage()]);
        }
    }

    private function createVenda() {
        try {
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (!$input || !isset($input['material_id']) || !isset($input['quantidade']) || !isset($input['valor_venda'])) {
                $this->sendResponse(400, ['error' => 'Dados inválidos. Necessário: material_id, quantidade, valor_venda']);
                return;
            }

            $material_id = intval($input['material_id']);
            $quantidade = intval($input['quantidade']);
            $valor_venda = floatval($input['valor_venda']);

            // Verificar se o material existe e tem estoque suficiente
            $stmt = $this->conn->prepare("SELECT * FROM materiais WHERE id = ?");
            $stmt->execute([$material_id]);
            $material = $stmt->fetch();

            if (!$material) {
                $this->sendResponse(404, ['error' => 'Material não encontrado']);
                return;
            }

            if ($material['quantidade'] < $quantidade) {
                $this->sendResponse(400, ['error' => 'Estoque insuficiente. Disponível: ' . $material['quantidade']]);
                return;
            }

            // Iniciar transação
            $this->conn->beginTransaction();

            try {
                // Calcular valores
                $valor_compra = floatval($material['valor_compra']);
                $valor_total_venda = $quantidade * $valor_venda;
                $lucro_unitario = $valor_venda - $valor_compra;
                $lucro_total = $quantidade * $lucro_unitario;

                // Inserir venda
                $stmt = $this->conn->prepare("
                    INSERT INTO vendas (material_id, quantidade, valor_unitario_compra, valor_unitario_venda, 
                                       valor_total_venda, lucro_unitario, lucro_total) 
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                ");
                $stmt->execute([
                    $material_id, $quantidade, $valor_compra, $valor_venda, 
                    $valor_total_venda, $lucro_unitario, $lucro_total
                ]);

                $venda_id = $this->conn->lastInsertId();

                // Inserir movimentação de saída
                $stmt = $this->conn->prepare("
                    INSERT INTO movimentacoes (material_id, tipo, quantidade, valor_unitario, valor_total, observacao) 
                    VALUES (?, 'saida', ?, ?, ?, ?)
                ");
                $stmt->execute([
                    $material_id, $quantidade, $valor_venda, $valor_total_venda, 
                    'Venda ID: ' . $venda_id
                ]);

                // Atualizar estoque do material
                $nova_quantidade = $material['quantidade'] - $quantidade;
                $stmt = $this->conn->prepare("UPDATE materiais SET quantidade = ? WHERE id = ?");
                $stmt->execute([$nova_quantidade, $material_id]);

                $this->conn->commit();

                // Retornar dados da venda
                $stmt = $this->conn->prepare("
                    SELECT v.*, m.nome as material_nome 
                    FROM vendas v 
                    JOIN materiais m ON v.material_id = m.id 
                    WHERE v.id = ?
                ");
                $stmt->execute([$venda_id]);
                $venda = $stmt->fetch();

                $this->sendResponse(201, $venda);

            } catch (Exception $e) {
                $this->conn->rollback();
                throw $e;
            }

        } catch (Exception $e) {
            $this->sendResponse(500, ['error' => 'Erro ao criar venda: ' . $e->getMessage()]);
        }
    }

    private function sendResponse($code, $data) {
        http_response_code($code);
        echo json_encode($data, JSON_NUMERIC_CHECK);
    }
}

$api = new VendasAPI();
$api->handleRequest();
?>