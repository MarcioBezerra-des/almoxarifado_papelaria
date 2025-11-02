# Sistema de Almoxarifado - Papelaria

Um sistema web simples e moderno para gerenciar o estoque de materiais de papelaria, desenvolvido com PHP, HTML, CSS, JavaScript e Docker.

## 🚀 Características

- **Interface moderna e responsiva** - Design limpo e intuitivo
- **CRUD completo** - Criar, visualizar, editar e excluir materiais
- **Sistema de vendas integrado** - Registre vendas e controle estoque automaticamente
- **Dashboard de lucros** - Acompanhe receitas, lucros e margens
- **Histórico de movimentações** - Rastreie todas as entradas e saídas
- **Busca em tempo real** - Encontre materiais rapidamente
- **Resumo do estoque** - Visualize totais de materiais, quantidades e valores
- **Validação de dados** - Entrada segura e consistente
- **Notificações** - Feedback visual para todas as ações

## 🛠️ Tecnologias Utilizadas

- **Backend:** ![PHP](https://img.shields.io/badge/PHP-8.0-777BB4?style=for-the-badge&logo=php&logoColor=white)
- **Frontend:** ![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
- **Banco de Dados:** ![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
- **Containerização:** ![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)
- **Icons:** Font Awesome

## 📋 Funcionalidades

### Gerenciamento de Materiais
- ✅ Adicionar novos materiais
- ✅ Editar materiais existentes
- ✅ Excluir materiais (com confirmação)
- ✅ Listar todos os materiais
- ✅ Buscar materiais por nome
- ✅ Controle automático de estoque

### Sistema de Vendas
- ✅ Realizar vendas com seleção de material
- ✅ Definir preços de venda personalizados
- ✅ Cálculo automático de lucros e margens
- ✅ Validação de estoque disponível
- ✅ Venda rápida diretamente da listagem
- ✅ Atualização automática do estoque

### Dashboard e Relatórios
- ✅ Dashboard de vendas em tempo real
- ✅ Métricas de receita e lucro
- ✅ Top produtos mais vendidos
- ✅ Histórico de vendas recentes
- ✅ Margem de lucro média

### Histórico de Movimentações
- ✅ Rastreamento completo de entradas e saídas
- ✅ Histórico por material
- ✅ Observações detalhadas
- ✅ Controle de datas e valores

### Informações dos Materiais
- **Nome** - Descrição do material
- **Quantidade** - Quantidade em estoque
- **Valor Unitário** - Preço por unidade
- **Valor Total** - Calculado automaticamente (quantidade × valor unitário)
- **Data de Cadastro** - Registro automático

### Dashboard
- Total de materiais diferentes
- Total de itens no estoque
- Valor total do estoque

## 🐳 Como Executar com Docker

### Pré-requisitos
- Docker instalado
- Docker Compose instalado

### Passos

1. **Clone ou baixe o projeto**
```bash
git clone https://github.com/MarcioBezerra-des/almoxarifado_papelaria
cd almoxarifado_papelaria
```

2. **Execute o Docker Compose**
```bash
docker-compose up -d
```

3. **Aguarde a inicialização**
O XAMPP pode levar alguns minutos para inicializar completamente.

4. **Acesse o sistema**
Abra o navegador e vá para:
```
http://localhost:8080/almoxarifado_papelaria/FrontEnd/
```

5. **Acesse o phpMyAdmin** (para gerenciar o banco de dados)
Abra o navegador e vá para:
```
http://localhost:8080/phpmyadmin
```

### Portas Utilizadas
- **8080** - Apache Web Server (mapeado da porta 80 interna)
- **3307** - MySQL Database (mapeado da porta 3306 interna)

## 📁 Estrutura do Projeto

```
almoxarifado_papelaria/
├── docker-compose.yaml          # Configuração do Docker
├── README.md                   # Este arquivo
├── TESTES.md                   # Roteiro de testes
├── gerenciar.bat               # Script de gerenciamento
├── BackEnd/
│   ├── api.php                 # API REST para materiais
│   └── vendas_api.php          # API REST para vendas
├── DataBase/
│   ├── db.php                  # Configuração e conexão do banco
│   ├── init.sql                # Script de inicialização
│   ├── dados_exemplo_phpmyadmin.sql    # Dados de exemplo
│   └── dados_teste_vendas.sql  # Dados de teste para vendas
└── FrontEnd/
    ├── index.html              # Interface principal
    ├── style.css               # Estilos CSS
    └── app.js                  # Lógica JavaScript completa
```

## 🗄️ Banco de Dados

O sistema cria automaticamente as seguintes tabelas:

### Banco: `almoxarifado_db`

#### Tabela: `materiais`
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INT AUTO_INCREMENT | Chave primária |
| nome | VARCHAR(255) | Nome do material |
| quantidade | INT | Quantidade em estoque |
| valor_compra | DECIMAL(10,2) | Valor de compra unitário |
| data_cadastro | TIMESTAMP | Data de criação |
| data_atualizacao | TIMESTAMP | Data da última atualização |

#### Tabela: `vendas`
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INT AUTO_INCREMENT | Chave primária |
| material_id | INT | ID do material vendido |
| quantidade | INT | Quantidade vendida |
| valor_unitario_compra | DECIMAL(10,2) | Valor de compra na época |
| valor_unitario_venda | DECIMAL(10,2) | Valor de venda |
| valor_total_venda | DECIMAL(10,2) | Total da venda |
| lucro_unitario | DECIMAL(10,2) | Lucro por unidade |
| lucro_total | DECIMAL(10,2) | Lucro total da venda |
| data_venda | TIMESTAMP | Data da venda |

#### Tabela: `movimentacoes`
| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | INT AUTO_INCREMENT | Chave primária |
| material_id | INT | ID do material |
| tipo | ENUM('entrada','saida') | Tipo de movimentação |
| quantidade | INT | Quantidade movimentada |
| valor_unitario | DECIMAL(10,2) | Valor unitário |
| valor_total | DECIMAL(10,2) | Valor total |
| observacao | TEXT | Observações |
| data_movimentacao | TIMESTAMP | Data da movimentação |

### Credenciais do Banco
- **Host:** localhost
- **Database:** almoxarifado_db
- **User:** root
- **Password:** (vazio)

### Acessando o phpMyAdmin
O phpMyAdmin está incluído no XAMPP e pode ser acessado em:
```
http://localhost:8080/phpmyadmin
```

**Credenciais para login:**
- **Usuário:** root
- **Senha:** (deixe em branco)

No phpMyAdmin você pode:
- Visualizar e editar dados das tabelas
- Executar queries SQL personalizadas
- Importar/exportar dados
- Gerenciar estrutura do banco
- Monitorar performance

**Para adicionar dados de exemplo via phpMyAdmin:**
1. Acesse o phpMyAdmin
2. Selecione o banco `almoxarifado_db`
3. Vá na aba "SQL"
4. Copie e cole o conteúdo do arquivo `/DataBase/dados_exemplo_phpmyadmin.sql`
5. Execute o script

## 🔧 APIs REST

### API de Materiais (`/BackEnd/api.php`)

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api.php` | Lista todos os materiais |
| GET | `/api.php/{id}` | Busca material por ID |
| POST | `/api.php` | Cria novo material |
| PUT | `/api.php/{id}` | Atualiza material |
| DELETE | `/api.php/{id}` | Exclui material |

### API de Vendas (`/BackEnd/vendas_api.php`)

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/vendas_api.php` | Lista todas as vendas |
| GET | `/vendas_api.php/{id}` | Busca venda por ID |
| POST | `/vendas_api.php` | Registra nova venda |
| GET | `/vendas_api.php/movimentacoes` | Lista movimentações |
| GET | `/vendas_api.php/movimentacoes/{material_id}` | Movimentações por material |
| GET | `/vendas_api.php/dashboard` | Dados do dashboard |

### Exemplos de Payload

**Criar/Editar Material (POST/PUT /api.php)**
```json
{
    "nome": "Caneta Azul BIC",
    "quantidade": 50,
    "valor": 2.50
}
```

**Registrar Venda (POST /vendas_api.php)**
```json
{
    "material_id": 1,
    "quantidade": 10,
    "valor_venda": 3.50
}
```

## 🎨 Interface do Usuário

### Características da UI
- **Design Responsivo** - Funciona em desktop, tablet e mobile
- **Tema Moderno** - Gradientes e sombras sutis
- **Animações Suaves** - Transições CSS
- **Feedback Visual** - Toasts para notificações
- **Modal de Confirmação** - Para ações destrutivas

### Cores Principais
- **Primária:** #667eea (azul)
- **Secundária:** #764ba2 (roxo)
- **Sucesso:** #38a169 (verde)
- **Erro:** #e53e3e (vermelho)

## 🔒 Segurança

### Medidas Implementadas
- **PDO Prepared Statements** - Proteção contra SQL Injection
- **Escape de HTML** - Proteção contra XSS
- **Validação de Entrada** - Frontend e backend
- **CORS Configurado** - Headers apropriados
- **Tratamento de Erros** - Logs seguros

## 🚀 Melhorias Futuras

### Funcionalidades Planejadas
- [ ] Sistema de usuários e autenticação
- [ ] Categorias de materiais
- [ ] Histórico de movimentações
- [ ] Relatórios em PDF
- [ ] Notificações de estoque baixo
- [ ] Importação/Exportação CSV
- [ ] API de terceiros
- [ ] Dashboard com gráficos

### Melhorias Técnicas
- [ ] Testes automatizados
- [ ] Cache Redis
- [ ] Logs estruturados
- [ ] Monitoramento
- [ ] SSL/HTTPS
- [ ] Backup automático

## 🐛 Troubleshooting

### Problemas Comuns

**1. Container não inicia**
```bash
# Verificar logs
docker-compose logs xampp

# Reiniciar containers
docker-compose down
docker-compose up -d
```

**2. Erro de conexão com banco**
- Aguarde alguns minutos para o MySQL inicializar
- Verifique se as portas não estão em uso

**3. Página não carrega**
- Verifique se está acessando a URL correta
- Confirme se o container está rodando: `docker ps`

**4. Problemas de permissão**
```bash
# No Windows, execute como administrador
# No Linux/Mac:
sudo docker-compose up -d
```

**5. phpMyAdmin não abre**
- Verifique se o container está rodando: `docker ps`
- Acesse: http://localhost:8080/phpmyadmin
- Use usuário: `root` e senha em branco

**6. Erro no phpMyAdmin "Cannot connect to MySQL server"**
- Aguarde alguns minutos para o MySQL inicializar
- Reinicie o container: `docker-compose restart`
