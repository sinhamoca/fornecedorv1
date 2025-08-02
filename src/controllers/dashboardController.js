class DashboardController {
  constructor(db) {
    this.db = db;
  }

  async getStats(req, res) {
    try {
      const stats = {};

      // Total de fornecedores ativos
      const fornecedores = await this.db.get(
        'SELECT COUNT(*) as total FROM fornecedores WHERE ativo = 1'
      );
      stats.totalFornecedores = fornecedores.total;

      // Fornecedores que fazem entrega
      const fornecedoresEntrega = await this.db.get(
        'SELECT COUNT(*) as total FROM fornecedores WHERE ativo = 1 AND faz_entrega = 1'
      );
      stats.fornecedoresComEntrega = fornecedoresEntrega.total;

      // Total de produtos ativos
      const produtos = await this.db.get(
        'SELECT COUNT(*) as total FROM produtos WHERE ativo = 1'
      );
      stats.totalProdutos = produtos.total;

      // Economia estimada (diferença entre maior e menor preço unitário)
      const economia = await this.db.get(`
        SELECT 
          SUM(max_preco - min_preco) * 100 as economia_mensal
        FROM (
          SELECT 
            produto_id,
            MAX(preco_unitario) as max_preco,
            MIN(preco_unitario) as min_preco
          FROM produto_fornecedor pf
          JOIN produtos p ON pf.produto_id = p.id
          WHERE pf.ativo = 1 AND p.ativo = 1
          GROUP BY produto_id
          HAVING COUNT(*) > 1
        )
      `);
      stats.economiaMensal = economia?.economia_mensal || 0;

      // Melhores ofertas (5 produtos com maior diferença de preço)
      const melhoresOfertas = await this.db.all(`
        SELECT 
          p.nome as produto_nome,
          p.categoria,
          f.nome as fornecedor_nome,
          f.faz_entrega,
          pf.preco,
          pf.unidade_venda,
          pf.quantidade_unidades,
          pf.preco_unitario,
          (max_preco - pf.preco_unitario) as economia_unitaria
        FROM produto_fornecedor pf
        JOIN produtos p ON pf.produto_id = p.id
        JOIN fornecedores f ON pf.fornecedor_id = f.id
        JOIN (
          SELECT 
            produto_id,
            MIN(preco_unitario) as min_preco,
            MAX(preco_unitario) as max_preco
          FROM produto_fornecedor
          WHERE ativo = 1
          GROUP BY produto_id
          HAVING COUNT(*) > 1
        ) stats ON pf.produto_id = stats.produto_id AND pf.preco_unitario = stats.min_preco
        WHERE pf.ativo = 1 AND p.ativo = 1 AND f.ativo = 1
        ORDER BY economia_unitaria DESC
        LIMIT 5
      `);
      stats.melhoresOfertas = melhoresOfertas;

      // Fornecedores por rating
      const topFornecedores = await this.db.all(`
        SELECT nome, rating, faz_entrega, 
               COUNT(pf.id) as total_produtos
        FROM fornecedores f
        LEFT JOIN produto_fornecedor pf ON f.id = pf.fornecedor_id AND pf.ativo = 1
        WHERE f.ativo = 1
        GROUP BY f.id
        ORDER BY f.rating DESC, total_produtos DESC
        LIMIT 5
      `);
      stats.topFornecedores = topFornecedores;

      res.json(stats);
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error);
      res.status(500).json({ error: 'Erro ao buscar estatísticas do dashboard' });
    }
  }

  async getResumoCompras(req, res) {
    try {
      const resumo = await this.db.all(`
        SELECT 
          p.nome as produto,
          p.categoria,
          MIN(pf.preco_unitario) as melhor_preco,
          MAX(pf.preco_unitario) as pior_preco,
          COUNT(pf.id) as total_fornecedores,
          f_melhor.nome as melhor_fornecedor,
          f_melhor.faz_entrega as melhor_faz_entrega
        FROM produtos p
        JOIN produto_fornecedor pf ON p.id = pf.produto_id
        JOIN produto_fornecedor pf_melhor ON p.id = pf_melhor.produto_id 
          AND pf.preco_unitario = (
            SELECT MIN(preco_unitario) 
            FROM produto_fornecedor 
            WHERE produto_id = p.id AND ativo = 1
          )
        JOIN fornecedores f_melhor ON pf_melhor.fornecedor_id = f_melhor.id
        WHERE p.ativo = 1 AND pf.ativo = 1 AND f_melhor.ativo = 1
        GROUP BY p.id
        ORDER BY (MAX(pf.preco_unitario) - MIN(pf.preco_unitario)) DESC
      `);

      res.json(resumo);
    } catch (error) {
      res.status(500).json({ error: 'Erro ao buscar resumo de compras' });
    }
  }
}

module.exports = DashboardController;

