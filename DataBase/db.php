<?php
class Database {
    private $host = 'localhost';
    private $dbname = 'almoxarifado_db';
    private $username = 'root';
    private $password = '';
    private $conn;

    public function __construct() {
        $this->connect();
        $this->createTable();
    }

    private function connect() {
        try {
            $this->conn = new PDO(
                "mysql:host={$this->host};dbname={$this->dbname};charset=utf8",
                $this->username,
                $this->password,
                [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
                ]
            );
        } catch (PDOException $e) {
            // Se o banco não existir, criar ele
            try {
                $this->conn = new PDO(
                    "mysql:host={$this->host};charset=utf8",
                    'root',
                    ''
                );
                $this->conn->exec("CREATE DATABASE IF NOT EXISTS {$this->dbname}");
                $this->conn->exec("USE {$this->dbname}");
                
            } catch (PDOException $e2) {
                die("Erro de conexão: " . $e2->getMessage());
            }
        }
    }

    private function createTable() {
        // Tabela de materiais (existente)
        $sql_materiais = "CREATE TABLE IF NOT EXISTS materiais (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(255) NOT NULL,
            quantidade INT NOT NULL DEFAULT 0,
            valor_compra DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
            data_cadastro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            data_atualizacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )";
        
        // Tabela de movimentações (entradas e saídas)
        $sql_movimentacoes = "CREATE TABLE IF NOT EXISTS movimentacoes (
            id INT AUTO_INCREMENT PRIMARY KEY,
            material_id INT NOT NULL,
            tipo ENUM('entrada', 'saida') NOT NULL,
            quantidade INT NOT NULL,
            valor_unitario DECIMAL(10, 2) NOT NULL,
            valor_total DECIMAL(10, 2) NOT NULL,
            observacao TEXT,
            data_movimentacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (material_id) REFERENCES materiais(id) ON DELETE CASCADE
        )";
        
        // Tabela de vendas
        $sql_vendas = "CREATE TABLE IF NOT EXISTS vendas (
            id INT AUTO_INCREMENT PRIMARY KEY,
            material_id INT NOT NULL,
            quantidade INT NOT NULL,
            valor_unitario_compra DECIMAL(10, 2) NOT NULL,
            valor_unitario_venda DECIMAL(10, 2) NOT NULL,
            valor_total_venda DECIMAL(10, 2) NOT NULL,
            lucro_unitario DECIMAL(10, 2) NOT NULL,
            lucro_total DECIMAL(10, 2) NOT NULL,
            data_venda TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (material_id) REFERENCES materiais(id) ON DELETE CASCADE
        )";
        
        $this->conn->exec($sql_materiais);
        $this->conn->exec($sql_movimentacoes);
        $this->conn->exec($sql_vendas);
        
        // Atualizar coluna valor para valor_compra se necessário
        try {
            $this->conn->exec("ALTER TABLE materiais CHANGE valor valor_compra DECIMAL(10, 2) NOT NULL DEFAULT 0.00");
        } catch (PDOException $e) {
            // Coluna já existe ou já foi renomeada
        }
    }

    public function getConnection() {
        return $this->conn;
    }
}
?>