class ProdutoController {
  constructor(db) {
    this.db = db;
  }

  async getAll(req, res) {
    try {
      const produtos = await this.db.all(`
        SELECT p.*, 
               COUNT(pf.id) as total_fornecedores,
               MIN(pf.preco_unitario) as melhor_preco_unitario
        FROM produtos p
        LEFT JOIN produto_fornecedor pf ON p.id = pf.produto_id AND pf.ativo = 1
        WHERE p.ativo = 1
        GROUP BY p.id
        ORDER BY p.nome
      `);
      
      res.json(produtos);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao buscar produtos' });
    }
  }

  async getById(req, res) {
    try {
      const { id } = req.params;
      const produto = await this.db.get(
        'SELECT * FROM produtos WHERE id = ? AND ativo = 1',
        [id]
      );
      
      if (!produto) {
        return res.status(404).json({ error: 'Produto não encontrado' });
      }
      
      res.json(produto);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao buscar produto' });
    }
  }

  async create(req, res) {
    try {
      const { nome, categoria, descricao, unidade_base } = req.body;
      
      if (!nome) {
        return res.status(400).json({ error: 'Nome é obrigatório' });
      }

      const result = await this.db.run(
        `INSERT INTO produtos (nome, categoria, descricao, unidade_base) 
         VALUES (?, ?, ?, ?)`,
        [nome, categoria, descricao, unidade_base || 'unidade']
      );

      const novoProduto = await this.db.get(
        'SELECT * FROM produtos WHERE id = ?',
        [result.id]
      );

      res.status(201).json(novoProduto);
    } catch (error) {
      if (error.message.includes('UNIQUE constraint failed')) {
        res.status(400).json({ error: 'Produto com este nome já existe' });
      } else {
        res.status(500).json({ error: 'Erro ao criar produto' });
      }
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;
      const { nome, categoria, descricao, unidade_base } = req.body;

      const produto = await this.db.get(
        'SELECT * FROM produtos WHERE id = ? AND ativo = 1',
        [id]
      );

      if (!produto) {
        return res.status(404).json({ error: 'Produto não encontrado' });
      }

      await this.db.run(
        `UPDATE produtos 
         SET nome = ?, categoria = ?, descricao = ?, unidade_base = ?, 
             updated_at = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        [nome, categoria, descricao, unidade_base, id]
      );

      const produtoAtualizado = await this.db.get(
        'SELECT * FROM produtos WHERE id = ?',
        [id]
      );

      res.json(produtoAtualizado);
    } catch (error) {
      if (error.message.includes('UNIQUE constraint failed')) {
        res.status(400).json({ error: 'Produto com este nome já existe' });
      } else {
        res.status(500).json({ error: 'Erro ao atualizar produto' });
      }
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;

      const produto = await this.db.get(
        'SELECT * FROM produtos WHERE id = ? AND ativo = 1',
        [id]
      );

      if (!produto) {
        return res.status(404).json({ error: 'Produto não encontrado' });
      }

      // Soft delete
      await this.db.run(
        'UPDATE produtos SET ativo = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [id]
      );

      res.json({ message: 'Produto removido com sucesso' });
    } catch (error) {
      res.status(500).json({ error: 'Erro ao remover produto' });
    }
  }

  async getFornecedores(req, res) {
    try {
      const { id } = req.params;
      
      const fornecedores = await this.db.all(`
        SELECT f.*, pf.preco, pf.unidade_venda, pf.quantidade_unidades, 
               pf.preco_unitario, pf.ultima_atualizacao
        FROM fornecedores f
        JOIN produto_fornecedor pf ON f.id = pf.fornecedor_id
        WHERE pf.produto_id = ? AND f.ativo = 1 AND pf.ativo = 1
        ORDER BY pf.preco_unitario ASC
      `, [id]);

      res.json(fornecedores);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao buscar fornecedores do produto' });
    }
  }

  async addPreco(req, res) {
    try {
      const { produto_id, fornecedor_id, preco, unidade_venda, quantidade_unidades } = req.body;

      if (!produto_id || !fornecedor_id || !preco || !unidade_venda || !quantidade_unidades) {
        return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
      }

      const result = await this.db.run(
        `INSERT OR REPLACE INTO produto_fornecedor 
         (produto_id, fornecedor_id, preco, unidade_venda, quantidade_unidades, ultima_atualizacao) 
         VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [produto_id, fornecedor_id, preco, unidade_venda, quantidade_unidades]
      );

      const novoPreco = await this.db.get(`
        SELECT pf.*, p.nome as produto_nome, f.nome as fornecedor_nome
        FROM produto_fornecedor pf
        JOIN produtos p ON pf.produto_id = p.id
        JOIN fornecedores f ON pf.fornecedor_id = f.id
        WHERE pf.produto_id = ? AND pf.fornecedor_id = ?
      `, [produto_id, fornecedor_id]);

      res.status(201).json(novoPreco);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao adicionar preço' });
    }
  }

  async removePreco(req, res) {
    try {
      const { produto_id, fornecedor_id } = req.params;

      const preco = await this.db.get(
        'SELECT * FROM produto_fornecedor WHERE produto_id = ? AND fornecedor_id = ? AND ativo = 1',
        [produto_id, fornecedor_id]
      );

      if (!preco) {
        return res.status(404).json({ error: 'Preço não encontrado' });
      }

      await this.db.run(
        'UPDATE produto_fornecedor SET ativo = 0 WHERE produto_id = ? AND fornecedor_id = ?',
        [produto_id, fornecedor_id]
      );

      res.json({ message: 'Preço removido com sucesso' });
    } catch (error) {
      res.status(500).json({ error: 'Erro ao remover preço' });
    }
  }

  async getComparacao(req, res) {
    try {
      const produtos = await this.db.all(`
        SELECT p.id, p.nome, p.categoria,
               json_group_array(
                 json_object(
                   'fornecedor_id', f.id,
                   'fornecedor_nome', f.nome,
                   'faz_entrega', f.faz_entrega,
                   'rating', f.rating,
                   'preco', pf.preco,
                   'unidade_venda', pf.unidade_venda,
                   'quantidade_unidades', pf.quantidade_unidades,
                   'preco_unitario', pf.preco_unitario,
                   'ultima_atualizacao', pf.ultima_atualizacao
                 )
               ) as precos
        FROM produtos p
        JOIN produto_fornecedor pf ON p.id = pf.produto_id
        JOIN fornecedores f ON pf.fornecedor_id = f.id
        WHERE p.ativo = 1 AND pf.ativo = 1 AND f.ativo = 1
        GROUP BY p.id, p.nome, p.categoria
        ORDER BY p.nome
      `);

      // Parse JSON strings
      const produtosComPrecos = produtos.map(produto => ({
        ...produto,
        precos: JSON.parse(produto.precos).sort((a, b) => a.preco_unitario - b.preco_unitario)
      }));

      res.json(produtosComPrecos);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao buscar comparação de preços' });
    }
  }
}

module.exports = ProdutoController;
