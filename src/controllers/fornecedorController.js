class FornecedorController {
  constructor(db) {
    this.db = db;
  }

  async getAll(req, res) {
    try {
      const fornecedores = await this.db.all(
        'SELECT * FROM fornecedores WHERE ativo = 1 ORDER BY nome'
      );
      res.json(fornecedores);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao buscar fornecedores' });
    }
  }

  async getById(req, res) {
    try {
      const { id } = req.params;
      const fornecedor = await this.db.get(
        'SELECT * FROM fornecedores WHERE id = ? AND ativo = 1',
        [id]
      );
      
      if (!fornecedor) {
        return res.status(404).json({ error: 'Fornecedor não encontrado' });
      }
      
      res.json(fornecedor);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao buscar fornecedor' });
    }
  }

  async create(req, res) {
    try {
      const { nome, telefone, email, endereco, faz_entrega, observacoes } = req.body;
      
      if (!nome) {
        return res.status(400).json({ error: 'Nome é obrigatório' });
      }

      const result = await this.db.run(
        `INSERT INTO fornecedores (nome, telefone, email, endereco, faz_entrega, observacoes) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [nome, telefone, email, endereco, faz_entrega ? 1 : 0, observacoes]
      );

      const novoFornecedor = await this.db.get(
        'SELECT * FROM fornecedores WHERE id = ?',
        [result.id]
      );

      res.status(201).json(novoFornecedor);
    } catch (error) {
      if (error.message.includes('UNIQUE constraint failed')) {
        res.status(400).json({ error: 'Fornecedor com este nome já existe' });
      } else {
        res.status(500).json({ error: 'Erro ao criar fornecedor' });
      }
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;
      const { nome, telefone, email, endereco, faz_entrega, rating, observacoes } = req.body;

      const fornecedor = await this.db.get(
        'SELECT * FROM fornecedores WHERE id = ? AND ativo = 1',
        [id]
      );

      if (!fornecedor) {
        return res.status(404).json({ error: 'Fornecedor não encontrado' });
      }

      await this.db.run(
        `UPDATE fornecedores 
         SET nome = ?, telefone = ?, email = ?, endereco = ?, faz_entrega = ?, 
             rating = ?, observacoes = ?, updated_at = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        [nome, telefone, email, endereco, faz_entrega ? 1 : 0, rating, observacoes, id]
      );

      const fornecedorAtualizado = await this.db.get(
        'SELECT * FROM fornecedores WHERE id = ?',
        [id]
      );

      res.json(fornecedorAtualizado);
    } catch (error) {
      if (error.message.includes('UNIQUE constraint failed')) {
        res.status(400).json({ error: 'Fornecedor com este nome já existe' });
      } else {
        res.status(500).json({ error: 'Erro ao atualizar fornecedor' });
      }
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;

      const fornecedor = await this.db.get(
        'SELECT * FROM fornecedores WHERE id = ? AND ativo = 1',
        [id]
      );

      if (!fornecedor) {
        return res.status(404).json({ error: 'Fornecedor não encontrado' });
      }

      // Soft delete
      await this.db.run(
        'UPDATE fornecedores SET ativo = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [id]
      );

      res.json({ message: 'Fornecedor removido com sucesso' });
    } catch (error) {
      res.status(500).json({ error: 'Erro ao remover fornecedor' });
    }
  }

  async getProdutos(req, res) {
    try {
      const { id } = req.params;
      
      const produtos = await this.db.all(`
        SELECT p.*, pf.preco, pf.unidade_venda, pf.quantidade_unidades, 
               pf.preco_unitario, pf.ultima_atualizacao
        FROM produtos p
        JOIN produto_fornecedor pf ON p.id = pf.produto_id
        WHERE pf.fornecedor_id = ? AND p.ativo = 1 AND pf.ativo = 1
        ORDER BY p.nome
      `, [id]);

      res.json(produtos);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao buscar produtos do fornecedor' });
    }
  }
}

module.exports = FornecedorController;

