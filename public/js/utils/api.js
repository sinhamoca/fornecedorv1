class API {
    constructor() {
        this.baseURL = window.location.origin;
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseURL}/api${endpoint}`;
        
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
            },
        };

        const mergedOptions = { ...defaultOptions, ...options };

        if (mergedOptions.body && typeof mergedOptions.body === 'object') {
            mergedOptions.body = JSON.stringify(mergedOptions.body);
        }

        try {
            const response = await fetch(url, mergedOptions);
            
            if (!response.ok) {
                const error = await response.json().catch(() => ({ error: 'Erro na requisição' }));
                throw new Error(error.error || `HTTP ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            console.error('Erro na API:', error);
            throw error;
        }
    }

    // Fornecedores
    async getFornecedores() {
        return this.request('/fornecedores');
    }

    async getFornecedor(id) {
        return this.request(`/fornecedores/${id}`);
    }

    async createFornecedor(data) {
        return this.request('/fornecedores', {
            method: 'POST',
            body: data
        });
    }

    async updateFornecedor(id, data) {
        return this.request(`/fornecedores/${id}`, {
            method: 'PUT',
            body: data
        });
    }

    async deleteFornecedor(id) {
        return this.request(`/fornecedores/${id}`, {
            method: 'DELETE'
        });
    }

    async getFornecedorProdutos(id) {
        return this.request(`/fornecedores/${id}/produtos`);
    }

    // Produtos
    async getProdutos() {
        return this.request('/produtos');
    }

    async getProduto(id) {
        return this.request(`/produtos/${id}`);
    }

    async createProduto(data) {
        return this.request('/produtos', {
            method: 'POST',
            body: data
        });
    }

    async updateProduto(id, data) {
        return this.request(`/produtos/${id}`, {
            method: 'PUT',
            body: data
        });
    }

    async deleteProduto(id) {
        return this.request(`/produtos/${id}`, {
            method: 'DELETE'
        });
    }

    async getProdutoFornecedores(id) {
        return this.request(`/produtos/${id}/fornecedores`);
    }

    async addPreco(data) {
        return this.request('/produtos/precos', {
            method: 'POST',
            body: data
        });
    }

    async removePreco(produtoId, fornecedorId) {
        return this.request(`/produtos/${produtoId}/fornecedores/${fornecedorId}`, {
            method: 'DELETE'
        });
    }

    async getComparacao() {
        return this.request('/produtos/comparacao');
    }

    // Dashboard
    async getDashboardStats() {
        return this.request('/dashboard/stats');
    }

    async getResumoCompras() {
        return this.request('/dashboard/resumo-compras');
    }
}

// Instância global da API
window.api = new API();
