const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

class Database {
  constructor() {
    this.dbPath = path.join(__dirname, '../../data/database.sqlite');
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
          this.initializeTables();
          resolve(this.db);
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
        preco_unitario REAL GENERATED ALWAYS AS (preco / quantidade_unidades) STORED,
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

    // Inserir dados de exemplo se não existirem
    await this.insertSampleData();
  }

  async insertSampleData() {
    const fornecedorCount = await this.get('SELECT COUNT(*) as count FROM fornecedores');
    
    if (fornecedorCount.count === 0) {
      const sampleFornecedores = [
        {
          nome: 'BD Distribuidora',
          telefone: '(11) 9999-9999',
          email: 'contato@bddist.com.br',
          faz_entrega: 1,
          rating: 4.5
        },
        {
          nome: 'HC Distribuidora',
          telefone: '(11) 8888-8888',
          email: 'vendas@hcdist.com.br',
          faz_entrega: 0,
          rating: 4.2
        },
        {
          nome: 'Super Atacado',
          telefone: '(11) 7777-7777',
          email: 'comercial@superatacado.com.br',
          faz_entrega: 1,
          rating: 4.7
        }
      ];

      for (const fornecedor of sampleFornecedores) {
        await this.run(
          `INSERT INTO fornecedores (nome, telefone, email, faz_entrega, rating) 
           VALUES (?, ?, ?, ?, ?)`,
          [fornecedor.nome, fornecedor.telefone, fornecedor.email, fornecedor.faz_entrega, fornecedor.rating]
        );
      }

      const sampleProdutos = [
        { nome: 'Copo 500ml', categoria: 'Descartáveis', unidade_base: 'unidade' },
        { nome: 'Guardanapo Premium', categoria: 'Papel', unidade_base: 'unidade' },
        { nome: 'Prato Descartável', categoria: 'Descartáveis', unidade_base: 'unidade' }
      ];

      for (const produto of sampleProdutos) {
        await this.run(
          `INSERT INTO produtos (nome, categoria, unidade_base) VALUES (?, ?, ?)`,
          [produto.nome, produto.categoria, produto.unidade_base]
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
        await this.run(
          `INSERT INTO produto_fornecedor (produto_id, fornecedor_id, preco, unidade_venda, quantidade_unidades) 
           VALUES (?, ?, ?, ?, ?)`,
          [preco.produto_id, preco.fornecedor_id, preco.preco, preco.unidade_venda, preco.quantidade_unidades]
        );
      }

      console.log('✅ Dados de exemplo inseridos');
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
      this.db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
}

module.exports = Database;
