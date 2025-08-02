const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const net = require('net');
const chalk = require('chalk');
const sqlite3 = require('sqlite3').verbose();

// Classes locais
class PortFinder {
  static async findAvailablePort(startPort = 3000, maxAttempts = 100) {
    for (let port = startPort; port < startPort + maxAttempts; port++) {
      if (await this.isPortAvailable(port)) {
        return port;
      }
    }
    throw new Error(`Nenhuma porta disponível encontrada entre ${startPort} e ${startPort + maxAttempts}`);
  }

  static isPortAvailable(port) {
    return new Promise((resolve) => {
      const server = net.createServer();
      
      server.listen(port, () => {
        server.once('close', () => {
          resolve(true);
        });
        server.close();
      });
      
      server.on('error', () => {
        resolve(false);
      });
    });
  }

  static logPortInfo(port) {
    console.log('\n' + '='.repeat(60));
    console.log(chalk.cyan.bold('🚀 SISTEMA COMPRASFÁCIL INICIADO COM SUCESSO!'));
    console.log('='.repeat(60));
    console.log(chalk.green(`📍 Servidor rodando na porta: ${chalk.yellow.bold(port)}`));
    console.log(chalk.green(`🌐 Acesse: ${chalk.blue.underline(`http://localhost:${port}`)}`));
    console.log(chalk.green(`📊 Dashboard: ${chalk.blue.underline(`http://localhost:${port}/dashboard`)}`));
    console.log(chalk.green(`🛠️  API Base: ${chalk.blue.underline(`http://localhost:${port}/api`)}`));
    console.log('='.repeat(60));
    console.log(chalk.magenta('💡 Comandos úteis do PM2:'));
    console.log(chalk.gray('   npm run pm2:logs    - Ver logs'));
    console.log(chalk.gray('   npm run pm2:monit   - Monitorar'));
    console.log(chalk.gray('   npm run pm2:restart - Reiniciar'));
    console.log('='.repeat(60) + '\n');
  }
}

// Base de dados SQLite persistente
class SQLiteDatabase {
  constructor() {
    this.dbPath = path.join(__dirname, 'data', 'compras.db');
    this.ensureDataDirectory();
    this.db = null;
  }

  ensureDataDirectory() {
    const dataDir = path.dirname(this.dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }

  async connect() {
    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(this.dbPath, (err) => {
        if (err) {
          console.error('Erro ao conectar com o banco:', err);
          reject(err);
        } else {
          console.log('✅ Conectado ao banco SQLite');
          this.initializeTables()
            .then(() => resolve(this.db))
            .catch(reject);
        }
      });
    });
  }

  async initializeTables() {
    const tables = [
      `CREATE TABLE IF NOT EXISTS fornecedores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL UNIQUE,
        telefone TEXT,
        email TEXT,
        endereco TEXT,
        faz_entrega BOOLEAN DEFAULT 0,
        rating REAL DEFAULT 0,
        observacoes TEXT,
        ativo BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS produtos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL UNIQUE,
        categoria TEXT,
        descricao TEXT,
        unidade_base TEXT DEFAULT 'unidade',
        ativo BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS produto_fornecedor (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        produto_id INTEGER NOT NULL,
        fornecedor_id INTEGER NOT NULL,
        preco REAL NOT NULL,
        unidade_venda TEXT NOT NULL,
        quantidade_unidades INTEGER DEFAULT 1,
        preco_unitario REAL,
        ultima_atualizacao DATETIME DEFAULT CURRENT_TIMESTAMP,
        ativo BOOLEAN DEFAULT 1,
        FOREIGN KEY (produto_id) REFERENCES produtos (id) ON DELETE CASCADE,
        FOREIGN KEY (fornecedor_id) REFERENCES fornecedores (id) ON DELETE CASCADE,
        UNIQUE(produto_id, fornecedor_id)
      )`
    ];

    for (const tableSQL of tables) {
      await this.run(tableSQL);
    }

    // Inserir dados de exemplo apenas se não existirem NENHUM fornecedor (incluindo inativos)
    await this.insertSampleDataIfEmpty();
  }

  async insertSampleDataIfEmpty() {
    try {
      // Verificar se existem fornecedores (ativos ou inativos)
      const fornecedorCount = await this.get('SELECT COUNT(*) as count FROM fornecedores');
      const produtoCount = await this.get('SELECT COUNT(*) as count FROM produtos');
      
      // Só inserir dados se não existir NENHUM registro
      if (fornecedorCount.count === 0 && produtoCount.count === 0) {
        console.log('📦 Inserindo dados de exemplo...');

        const sampleFornecedores = [
          {
            nome: 'BD Distribuidora',
            telefone: '(11) 9999-9999',
            email: 'contato@bd.com',
            endereco: 'Rua das Flores, 123 - São Paulo/SP',
            faz_entrega: 1,
            rating: 4.5,
            observacoes: 'Fornecedor confiável, sempre pontual'
          },
          {
            nome: 'HC Distribuidora',
            telefone: '(11) 8888-8888',
            email: 'vendas@hc.com',
            endereco: 'Av. Paulista, 456 - São Paulo/SP',
            faz_entrega: 0,
            rating: 4.2,
            observacoes: 'Preços competitivos, apenas retirada'
          },
          {
            nome: 'Super Atacado',
            telefone: '(11) 7777-7777',
            email: 'comercial@super.com',
            endereco: 'Rua do Comércio, 789 - São Paulo/SP',
            faz_entrega: 1,
            rating: 4.7,
            observacoes: 'Melhor preço da região'
          }
        ];

        for (const fornecedor of sampleFornecedores) {
          await this.run(
            `INSERT INTO fornecedores (nome, telefone, email, endereco, faz_entrega, rating, observacoes) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [fornecedor.nome, fornecedor.telefone, fornecedor.email, fornecedor.endereco, fornecedor.faz_entrega, fornecedor.rating, fornecedor.observacoes]
          );
        }

        const sampleProdutos = [
          { nome: 'Copo 500ml', categoria: 'Descartáveis', descricao: 'Copo descartável transparente 500ml', unidade_base: 'unidade' },
          { nome: 'Guardanapo Premium', categoria: 'Papel', descricao: 'Guardanapo de papel premium, folha dupla', unidade_base: 'unidade' },
          { nome: 'Prato Descartável', categoria: 'Descartáveis', descricao: 'Prato descartável branco, resistente', unidade_base: 'unidade' }
        ];

        for (const produto of sampleProdutos) {
          await this.run(
            `INSERT INTO produtos (nome, categoria, descricao, unidade_base) VALUES (?, ?, ?, ?)`,
            [produto.nome, produto.categoria, produto.descricao, produto.unidade_base]
          );
        }

        // Preços de exemplo
        const samplePrecos = [
          { produto_id: 1, fornecedor_id: 1, preco: 125, unidade_venda: 'Caixa', quantidade_unidades: 100 },
          { produto_id: 1, fornecedor_id: 2, preco: 135, unidade_venda: 'Caixa', quantidade_unidades: 100 },
          { produto_id: 1, fornecedor_id: 3, preco: 118, unidade_venda: 'Caixa', quantidade_unidades: 100 },
          { produto_id: 2, fornecedor_id: 1, preco: 45, unidade_venda: 'Pacote', quantidade_unidades: 500 },
          { produto_id: 2, fornecedor_id: 2, preco: 52, unidade_venda: 'Pacote', quantidade_unidades: 500 }
        ];

        for (const preco of samplePrecos) {
          const precoUnitario = preco.preco / preco.quantidade_unidades;
          await this.run(
            `INSERT INTO produto_fornecedor (produto_id, fornecedor_id, preco, unidade_venda, quantidade_unidades, preco_unitario) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [preco.produto_id, preco.fornecedor_id, preco.preco, preco.unidade_venda, preco.quantidade_unidades, precoUnitario]
          );
        }

        console.log('✅ Dados de exemplo inseridos');
      } else {
        console.log(`📋 Banco já possui dados: ${fornecedorCount.count} fornecedores, ${produtoCount.count} produtos`);
      }
    } catch (error) {
      console.error('⚠️  Erro ao inserir dados de exemplo (ignorando):', error.message);
      // Não vamos parar o servidor por causa disso
    }
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  close() {
    return new Promise((resolve, reject) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      } else {
        resolve();
      }
    });
  }

  // Métodos para fornecedores
  async getFornecedores() {
    return this.all('SELECT * FROM fornecedores WHERE ativo = 1 ORDER BY nome');
  }

  async getFornecedor(id) {
    return this.get('SELECT * FROM fornecedores WHERE id = ? AND ativo = 1', [id]);
  }

  async createFornecedor(data) {
    const result = await this.run(
      `INSERT INTO fornecedores (nome, telefone, email, endereco, faz_entrega, rating, observacoes) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [data.nome, data.telefone || null, data.email || null, data.endereco || null, data.faz_entrega ? 1 : 0, data.rating || 0, data.observacoes || null]
    );
    return this.getFornecedor(result.id);
  }

  async updateFornecedor(id, data) {
    await this.run(
      `UPDATE fornecedores 
       SET nome = ?, telefone = ?, email = ?, endereco = ?, faz_entrega = ?, rating = ?, observacoes = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ? AND ativo = 1`,
      [data.nome, data.telefone || null, data.email || null, data.endereco || null, data.faz_entrega ? 1 : 0, data.rating || 0, data.observacoes || null, id]
    );
    return this.getFornecedor(id);
  }

  async deleteFornecedor(id) {
    const result = await this.run('UPDATE fornecedores SET ativo = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND ativo = 1', [id]);
    return result.changes > 0;
  }

  // Métodos para produtos
  async getProdutos() {
    const produtos = await this.all(`
      SELECT p.*, 
             COUNT(pf.id) as total_fornecedores,
             MIN(pf.preco_unitario) as melhor_preco_unitario
      FROM produtos p
      LEFT JOIN produto_fornecedor pf ON p.id = pf.produto_id AND pf.ativo = 1
      WHERE p.ativo = 1
      GROUP BY p.id
      ORDER BY p.nome
    `);
    return produtos;
  }

  async getProduto(id) {
    return this.get('SELECT * FROM produtos WHERE id = ? AND ativo = 1', [id]);
  }

  async createProduto(data) {
    const result = await this.run(
      `INSERT INTO produtos (nome, categoria, descricao, unidade_base) 
       VALUES (?, ?, ?, ?)`,
      [data.nome, data.categoria || null, data.descricao || null, data.unidade_base || 'unidade']
    );
    return this.getProduto(result.id);
  }

  async updateProduto(id, data) {
    await this.run(
      `UPDATE produtos 
       SET nome = ?, categoria = ?, descricao = ?, unidade_base = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ? AND ativo = 1`,
      [data.nome, data.categoria || null, data.descricao || null, data.unidade_base || 'unidade', id]
    );
    return this.getProduto(id);
  }

  async deleteProduto(id) {
    // Soft delete do produto e seus preços
    await this.run('UPDATE produto_fornecedor SET ativo = 0 WHERE produto_id = ?', [id]);
    const result = await this.run('UPDATE produtos SET ativo = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND ativo = 1', [id]);
    return result.changes > 0;
  }

  // Métodos para produto-fornecedor
  async getProdutoFornecedores(produtoId) {
    return this.all(`
      SELECT f.*, pf.preco, pf.unidade_venda, pf.quantidade_unidades, 
             pf.preco_unitario, pf.ultima_atualizacao
      FROM fornecedores f
      JOIN produto_fornecedor pf ON f.id = pf.fornecedor_id
      WHERE pf.produto_id = ? AND f.ativo = 1 AND pf.ativo = 1
      ORDER BY pf.preco_unitario ASC
    `, [produtoId]);
  }

  async addPreco(data) {
    const precoUnitario = data.preco / data.quantidade_unidades;
    
    // Verificar se já existe
    const existing = await this.get(
      'SELECT id FROM produto_fornecedor WHERE produto_id = ? AND fornecedor_id = ? AND ativo = 1',
      [data.produto_id, data.fornecedor_id]
    );

    if (existing) {
      // Atualizar existente
      await this.run(
        `UPDATE produto_fornecedor 
         SET preco = ?, unidade_venda = ?, quantidade_unidades = ?, preco_unitario = ?, ultima_atualizacao = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        [data.preco, data.unidade_venda, data.quantidade_unidades, precoUnitario, existing.id]
      );
      return this.get('SELECT * FROM produto_fornecedor WHERE id = ?', [existing.id]);
    } else {
      // Criar novo
      const result = await this.run(
        `INSERT INTO produto_fornecedor (produto_id, fornecedor_id, preco, unidade_venda, quantidade_unidades, preco_unitario) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [data.produto_id, data.fornecedor_id, data.preco, data.unidade_venda, data.quantidade_unidades, precoUnitario]
      );
      return this.get('SELECT * FROM produto_fornecedor WHERE id = ?', [result.id]);
    }
  }

  async removePreco(produtoId, fornecedorId) {
    const result = await this.run(
      'UPDATE produto_fornecedor SET ativo = 0 WHERE produto_id = ? AND fornecedor_id = ? AND ativo = 1',
      [produtoId, fornecedorId]
    );
    return result.changes > 0;
  }

  // Métodos para comparação e dashboard
  async getComparacao() {
    const produtos = await this.all(`
      SELECT p.id, p.nome, p.categoria
      FROM produtos p
      WHERE p.ativo = 1 AND EXISTS (
        SELECT 1 FROM produto_fornecedor pf 
        WHERE pf.produto_id = p.id AND pf.ativo = 1
      )
      ORDER BY p.nome
    `);

    const result = [];
    for (const produto of produtos) {
      const precos = await this.all(`
        SELECT pf.*, f.nome as fornecedor_nome, f.faz_entrega, f.rating
        FROM produto_fornecedor pf
        JOIN fornecedores f ON pf.fornecedor_id = f.id
        WHERE pf.produto_id = ? AND pf.ativo = 1 AND f.ativo = 1
        ORDER BY pf.preco_unitario ASC
      `, [produto.id]);

      if (precos.length > 0) {
        result.push({
          ...produto,
          precos
        });
      }
    }

    return result;
  }

  async getDashboardStats() {
    const [fornecedores, produtos, fornecedoresEntrega] = await Promise.all([
      this.get('SELECT COUNT(*) as total FROM fornecedores WHERE ativo = 1'),
      this.get('SELECT COUNT(*) as total FROM produtos WHERE ativo = 1'),
      this.get('SELECT COUNT(*) as total FROM fornecedores WHERE ativo = 1 AND faz_entrega = 1')
    ]);

    // Calcular economia estimada
    const economia = await this.get(`
      SELECT SUM(economia) as total FROM (
        SELECT (MAX(preco_unitario) - MIN(preco_unitario)) * 100 as economia
        FROM produto_fornecedor pf
        JOIN produtos p ON pf.produto_id = p.id
        WHERE pf.ativo = 1 AND p.ativo = 1
        GROUP BY produto_id
        HAVING COUNT(*) > 1
      )
    `);

    // Melhores ofertas
    const melhoresOfertas = await this.all(`
      SELECT p.nome as produto_nome, p.categoria, f.nome as fornecedor_nome,
             f.faz_entrega, pf.preco, pf.unidade_venda, pf.quantidade_unidades,
             pf.preco_unitario, (max_preco - pf.preco_unitario) as economia_unitaria
      FROM produto_fornecedor pf
      JOIN produtos p ON pf.produto_id = p.id
      JOIN fornecedores f ON pf.fornecedor_id = f.id
      JOIN (
        SELECT produto_id, MIN(preco_unitario) as min_preco, MAX(preco_unitario) as max_preco
        FROM produto_fornecedor
        WHERE ativo = 1
        GROUP BY produto_id
        HAVING COUNT(*) > 1
      ) stats ON pf.produto_id = stats.produto_id AND pf.preco_unitario = stats.min_preco
      WHERE pf.ativo = 1 AND p.ativo = 1 AND f.ativo = 1
      ORDER BY economia_unitaria DESC
      LIMIT 5
    `);

    // Top fornecedores
    const topFornecedores = await this.all(`
      SELECT f.*, COUNT(pf.id) as total_produtos
      FROM fornecedores f
      LEFT JOIN produto_fornecedor pf ON f.id = pf.fornecedor_id AND pf.ativo = 1
      WHERE f.ativo = 1
      GROUP BY f.id
      ORDER BY f.rating DESC, total_produtos DESC
      LIMIT 5
    `);

    return {
      totalFornecedores: fornecedores.total,
      fornecedoresComEntrega: fornecedoresEntrega.total,
      totalProdutos: produtos.total,
      economiaMensal: economia?.total || 0,
      melhoresOfertas: melhoresOfertas,
      topFornecedores: topFornecedores
    };
  }

  async getResumoCompras() {
    return this.all(`
      SELECT p.nome as produto, p.categoria,
             MIN(pf.preco_unitario) as melhor_preco,
             MAX(pf.preco_unitario) as pior_preco,
             COUNT(pf.id) as total_fornecedores,
             f_melhor.nome as melhor_fornecedor,
             f_melhor.faz_entrega as melhor_faz_entrega
      FROM produtos p
      JOIN produto_fornecedor pf ON p.id = pf.produto_id
      JOIN produto_fornecedor pf_melhor ON p.id = pf_melhor.produto_id 
        AND pf_melhor.preco_unitario = (
          SELECT MIN(preco_unitario) 
          FROM produto_fornecedor 
          WHERE produto_id = p.id AND ativo = 1
        )
      JOIN fornecedores f_melhor ON pf_melhor.fornecedor_id = f_melhor.id
      WHERE p.ativo = 1 AND pf.ativo = 1 AND f_melhor.ativo = 1
      GROUP BY p.id
      ORDER BY (MAX(pf.preco_unitario) - MIN(pf.preco_unitario)) DESC
    `);
  }
}

// Configuração do servidor
class SistemaComprasServer {
  constructor() {
    this.app = express();
    this.db = new SQLiteDatabase();
    this.port = null;
    this.setupMiddlewares();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  setupMiddlewares() {
    // Segurança básica
    this.app.use(helmet({
      contentSecurityPolicy: false,
    }));

    // CORS
    this.app.use(cors({
      origin: true,
      credentials: true
    }));

    // Compressão
    this.app.use(compression());

    // Rate limiting
    const limiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 1000,
      message: 'Muitas requisições, tente novamente em 15 minutos'
    });
    this.app.use('/api/', limiter);

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Arquivos estáticos
    this.app.use(express.static(path.join(__dirname, 'public'), {
      setHeaders: (res, path) => {
        if (path.endsWith('.js')) {
          res.setHeader('Content-Type', 'application/javascript');
        } else if (path.endsWith('.css')) {
          res.setHeader('Content-Type', 'text/css');
        }
      }
    }));
  }

  setupRoutes() {
    // Health check
    this.app.get('/health', (req, res) => {
      res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
      });
    });

    // Rotas da API completas
    this.setupFornecedorRoutes();
    this.setupProdutoRoutes();
    this.setupDashboardRoutes();

    // Rota principal
    this.app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    });

    // Fallback para SPA
    this.app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API endpoint não encontrado' });
      } else {
        res.sendFile(path.join(__dirname, 'public', 'index.html'));
      }
    });
  }

  setupFornecedorRoutes() {
    // GET /api/fornecedores
    this.app.get('/api/fornecedores', async (req, res) => {
      try {
        const fornecedores = await this.db.getFornecedores();
        res.json(fornecedores);
      } catch (error) {
        console.error('Erro ao buscar fornecedores:', error);
        res.status(500).json({ error: 'Erro ao buscar fornecedores' });
      }
    });

    // GET /api/fornecedores/:id
    this.app.get('/api/fornecedores/:id', async (req, res) => {
      try {
        const fornecedor = await this.db.getFornecedor(req.params.id);
        if (!fornecedor) {
          return res.status(404).json({ error: 'Fornecedor não encontrado' });
        }
        res.json(fornecedor);
      } catch (error) {
        console.error('Erro ao buscar fornecedor:', error);
        res.status(500).json({ error: 'Erro ao buscar fornecedor' });
      }
    });

    // POST /api/fornecedores
    this.app.post('/api/fornecedores', async (req, res) => {
      try {
        const { nome } = req.body;
        if (!nome || nome.trim() === '') {
          return res.status(400).json({ error: 'Nome é obrigatório' });
        }

        const novoFornecedor = await this.db.createFornecedor(req.body);
        console.log('Fornecedor criado:', novoFornecedor);
        res.status(201).json(novoFornecedor);
      } catch (error) {
        console.error('Erro ao criar fornecedor:', error);
        if (error.message.includes('UNIQUE constraint failed')) {
          res.status(400).json({ error: 'Fornecedor com este nome já existe' });
        } else {
          res.status(500).json({ error: 'Erro ao criar fornecedor' });
        }
      }
    });

    // PUT /api/fornecedores/:id
    this.app.put('/api/fornecedores/:id', async (req, res) => {
      try {
        const fornecedorAtualizado = await this.db.updateFornecedor(req.params.id, req.body);
        if (!fornecedorAtualizado) {
          return res.status(404).json({ error: 'Fornecedor não encontrado' });
        }
        console.log('Fornecedor atualizado:', fornecedorAtualizado);
        res.json(fornecedorAtualizado);
      } catch (error) {
        console.error('Erro ao atualizar fornecedor:', error);
        if (error.message.includes('UNIQUE constraint failed')) {
          res.status(400).json({ error: 'Fornecedor com este nome já existe' });
        } else {
          res.status(500).json({ error: 'Erro ao atualizar fornecedor' });
        }
      }
    });

    // DELETE /api/fornecedores/:id
    this.app.delete('/api/fornecedores/:id', async (req, res) => {
      try {
        const deletado = await this.db.deleteFornecedor(req.params.id);
        if (!deletado) {
          return res.status(404).json({ error: 'Fornecedor não encontrado' });
        }
        console.log('Fornecedor removido, ID:', req.params.id);
        res.json({ message: 'Fornecedor removido com sucesso' });
      } catch (error) {
        console.error('Erro ao remover fornecedor:', error);
        res.status(500).json({ error: 'Erro ao remover fornecedor' });
      }
    });

    // GET /api/fornecedores/:id/produtos
    this.app.get('/api/fornecedores/:id/produtos', async (req, res) => {
      try {
        const produtos = await this.db.all(`
          SELECT p.*, pf.preco, pf.unidade_venda, pf.quantidade_unidades, pf.preco_unitario, pf.ultima_atualizacao
          FROM produtos p
          JOIN produto_fornecedor pf ON p.id = pf.produto_id
          WHERE pf.fornecedor_id = ? AND p.ativo = 1 AND pf.ativo = 1
          ORDER BY p.nome
        `, [req.params.id]);
        res.json(produtos);
      } catch (error) {
        console.error('Erro ao buscar produtos do fornecedor:', error);
        res.status(500).json({ error: 'Erro ao buscar produtos do fornecedor' });
      }
    });
  }

  setupProdutoRoutes() {
    // GET /api/produtos
    this.app.get('/api/produtos', async (req, res) => {
      try {
        const produtos = await this.db.getProdutos();
        res.json(produtos);
      } catch (error) {
        console.error('Erro ao buscar produtos:', error);
        res.status(500).json({ error: 'Erro ao buscar produtos' });
      }
    });

    // GET /api/produtos/comparacao
    this.app.get('/api/produtos/comparacao', async (req, res) => {
      try {
        const comparacao = await this.db.getComparacao();
        res.json(comparacao);
      } catch (error) {
        console.error('Erro ao buscar comparação:', error);
        res.status(500).json({ error: 'Erro ao buscar comparação' });
      }
    });

    // GET /api/produtos/:id
    this.app.get('/api/produtos/:id', async (req, res) => {
      try {
        const produto = await this.db.getProduto(req.params.id);
        if (!produto) {
          return res.status(404).json({ error: 'Produto não encontrado' });
        }
        res.json(produto);
      } catch (error) {
        console.error('Erro ao buscar produto:', error);
        res.status(500).json({ error: 'Erro ao buscar produto' });
      }
    });

    // POST /api/produtos
    this.app.post('/api/produtos', async (req, res) => {
      try {
        const { nome } = req.body;
        if (!nome || nome.trim() === '') {
          return res.status(400).json({ error: 'Nome é obrigatório' });
        }

        const novoProduto = await this.db.createProduto(req.body);
        console.log('Produto criado:', novoProduto);
        res.status(201).json(novoProduto);
      } catch (error) {
        console.error('Erro ao criar produto:', error);
        if (error.message.includes('UNIQUE constraint failed')) {
          res.status(400).json({ error: 'Produto com este nome já existe' });
        } else {
          res.status(500).json({ error: 'Erro ao criar produto' });
        }
      }
    });

    // PUT /api/produtos/:id
    this.app.put('/api/produtos/:id', async (req, res) => {
      try {
        const produtoAtualizado = await this.db.updateProduto(req.params.id, req.body);
        if (!produtoAtualizado) {
          return res.status(404).json({ error: 'Produto não encontrado' });
        }
        console.log('Produto atualizado:', produtoAtualizado);
        res.json(produtoAtualizado);
      } catch (error) {
        console.error('Erro ao atualizar produto:', error);
        if (error.message.includes('UNIQUE constraint failed')) {
          res.status(400).json({ error: 'Produto com este nome já existe' });
        } else {
          res.status(500).json({ error: 'Erro ao atualizar produto' });
        }
      }
    });

    // DELETE /api/produtos/:id
    this.app.delete('/api/produtos/:id', async (req, res) => {
      try {
        const deletado = await this.db.deleteProduto(req.params.id);
        if (!deletado) {
          return res.status(404).json({ error: 'Produto não encontrado' });
        }
        console.log('Produto removido, ID:', req.params.id);
        res.json({ message: 'Produto removido com sucesso' });
      } catch (error) {
        console.error('Erro ao remover produto:', error);
        res.status(500).json({ error: 'Erro ao remover produto' });
      }
    });

    // GET /api/produtos/:id/fornecedores
    this.app.get('/api/produtos/:id/fornecedores', async (req, res) => {
      try {
        const fornecedores = await this.db.getProdutoFornecedores(req.params.id);
        res.json(fornecedores);
      } catch (error) {
        console.error('Erro ao buscar fornecedores do produto:', error);
        res.status(500).json({ error: 'Erro ao buscar fornecedores do produto' });
      }
    });

    // POST /api/produtos/precos
    this.app.post('/api/produtos/precos', async (req, res) => {
      try {
        const { produto_id, fornecedor_id, preco, unidade_venda, quantidade_unidades } = req.body;

        if (!produto_id || !fornecedor_id || !preco || !unidade_venda || !quantidade_unidades) {
          return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
        }

        const novoPreco = await this.db.addPreco(req.body);
        console.log('Preço adicionado:', novoPreco);
        res.status(201).json(novoPreco);
      } catch (error) {
        console.error('Erro ao adicionar preço:', error);
        res.status(500).json({ error: 'Erro ao adicionar preço' });
      }
    });

    // DELETE /api/produtos/:produto_id/fornecedores/:fornecedor_id
    this.app.delete('/api/produtos/:produto_id/fornecedores/:fornecedor_id', async (req, res) => {
      try {
        const removido = await this.db.removePreco(req.params.produto_id, req.params.fornecedor_id);
        if (!removido) {
          return res.status(404).json({ error: 'Preço não encontrado' });
        }
        console.log('Preço removido, Produto:', req.params.produto_id, 'Fornecedor:', req.params.fornecedor_id);
        res.json({ message: 'Preço removido com sucesso' });
      } catch (error) {
        console.error('Erro ao remover preço:', error);
        res.status(500).json({ error: 'Erro ao remover preço' });
      }
    });
  }

  setupDashboardRoutes() {
    // GET /api/dashboard/stats
    this.app.get('/api/dashboard/stats', async (req, res) => {
      try {
        const stats = await this.db.getDashboardStats();
        res.json(stats);
      } catch (error) {
        console.error('Erro ao buscar estatísticas:', error);
        res.status(500).json({ error: 'Erro ao buscar estatísticas' });
      }
    });

    // GET /api/dashboard/resumo-compras
    this.app.get('/api/dashboard/resumo-compras', async (req, res) => {
      try {
        const resumo = await this.db.getResumoCompras();
        res.json(resumo);
      } catch (error) {
        console.error('Erro ao buscar resumo de compras:', error);
        res.status(500).json({ error: 'Erro ao buscar resumo de compras' });
      }
    });
  }

  setupErrorHandling() {
    // 404 Handler
    this.app.use((req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Rota não encontrada' });
      } else {
        res.status(404).send('Página não encontrada');
      }
    });

    // Error Handler
    this.app.use((err, req, res, next) => {
      console.error('Erro não tratado:', err);
      res.status(500).json({ 
        error: 'Erro interno do servidor',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
      });
    });
  }

  async start() {
    try {
      // Conectar ao banco SQLite
      await this.db.connect();

      // Encontrar porta disponível
      this.port = await PortFinder.findAvailablePort(
        process.env.PORT || 3000
      );

      // Iniciar servidor
      this.app.listen(this.port, () => {
        PortFinder.logPortInfo(this.port);
        console.log('📦 Base de dados SQLite inicializada');
        console.log(`💾 Banco de dados salvo em: ${this.db.dbPath}`);
      });

      // Graceful shutdown
      process.on('SIGTERM', this.shutdown.bind(this));
      process.on('SIGINT', this.shutdown.bind(this));

    } catch (error) {
      console.error('Erro ao iniciar servidor:', error);
      process.exit(1);
    }
  }

  async shutdown() {
    console.log('\n🔄 Encerrando servidor...');
    
    if (this.db) {
      await this.db.close();
      console.log('✅ Banco de dados fechado');
    }
    
    console.log('✅ Servidor encerrado com sucesso');
    process.exit(0);
  }
}

// Iniciar servidor se executado diretamente
if (require.main === module) {
  const server = new SistemaComprasServer();
  server.start();
}

module.exports = SistemaComprasServer;
