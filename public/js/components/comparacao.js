class Comparacao {
    constructor() {
        this.produtoComparacoes = [];
        this.filteredComparacoes = [];
        this.searchTerm = '';
        this.sortBy = 'nome';
        this.sortDirection = 'asc';
        this.showOnlyWithPrices = true;
    }

    async render() {
        try {
            await this.loadComparacoes();
            this.filteredComparacoes = [...this.produtoComparacoes];
            
            return `
                <div class="space-y-6 animate-fade-in">
                    <!-- Header -->
                    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <h2 class="text-2xl font-bold text-gray-900">Comparação de Preços</h2>
                            <p class="text-gray-600">Compare preços entre fornecedores e encontre as melhores ofertas</p>
                        </div>
                        <div class="flex space-x-2">
                            <button onclick="comparacao.exportComparison()" class="btn-secondary">
                                <i data-lucide="download" class="w-4 h-4"></i>
                                <span>Exportar</span>
                            </button>
                            <button onclick="comparacao.refresh()" class="btn-secondary">
                                <i data-lucide="refresh-cw" class="w-4 h-4"></i>
                                <span>Atualizar</span>
                            </button>
                        </div>
                    </div>

                    <!-- Filters -->
                    <div class="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                        <div class="flex flex-col lg:flex-row gap-4">
                            <div class="flex-1">
                                <div class="relative">
                                    <i data-lucide="search" class="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                                    <input
                                        type="text"
                                        placeholder="Buscar produtos..."
                                        class="form-input pl-10"
                                        onkeyup="comparacao.handleSearch(this.value)"
                                    />
                                </div>
                            </div>
                            <div class="flex gap-2">
                                <label class="flex items-center space-x-2">
                                    <input
                                        type="checkbox"
                                        checked="${this.showOnlyWithPrices}"
                                        onchange="comparacao.toggleShowOnlyWithPrices(this.checked)"
                                        class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                    <span class="text-sm text-gray-700">Apenas com preços</span>
                                </label>
                                <select class="form-select" onchange="comparacao.handleSort(this.value)">
                                    <option value="nome-asc">Nome (A-Z)</option>
                                    <option value="nome-desc">Nome (Z-A)</option>
                                    <option value="economia-desc">Maior Economia</option>
                                    <option value="melhor_preco-asc">Menor Preço</option>
                                    <option value="total_fornecedores-desc">Mais Fornecedores</option>
                                </select>
                            </div>
                        </div>
                        
                        <!-- Quick Stats -->
                        <div class="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
                            <span>Produtos: <strong>${this.produtoComparacoes.length}</strong></span>
                            <span>Economia total: <strong>${this.getTotalEconomia()}</strong></span>
                            <span>Melhor fornecedor: <strong>${this.getMelhorFornecedor()}</strong></span>
                        </div>
                    </div>

                    <!-- Comparações -->
                    <div id="comparacoes-container" class="space-y-6">
                        ${this.renderComparacoes()}
                    </div>
                </div>
            `;
        } catch (error) {
            return this.renderError();
        }
    }

    async loadComparacoes() {
        try {
            this.produtoComparacoes = await api.getComparacao();
        } catch (error) {
            console.error('Erro ao carregar comparações:', error);
            throw error;
        }
    }

    renderComparacoes() {
        if (this.filteredComparacoes.length === 0) {
            return this.renderEmpty();
        }

        return this.filteredComparacoes.map((produto, index) => `
            <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-slide-up" style="animation-delay: ${index * 0.1}s">
                <!-- Header do Produto -->
                <div class="p-6 border-b border-gray-200">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-4">
                            <div class="w-12 h-12 bg-gradient-to-r from-green-400 to-blue-500 rounded-lg flex items-center justify-center">
                                <i data-lucide="package" class="w-6 h-6 text-white"></i>
                            </div>
                            <div>
                                <h3 class="text-lg font-semibold text-gray-900">${produto.nome}</h3>
                                <div class="flex items-center space-x-4 text-sm text-gray-600">
                                    <span class="status-tag info">${produto.categoria}</span>
                                    <span>${produto.precos.length} fornecedores</span>
                                    ${this.getEconomiaProduto(produto) > 0 ? `
                                        <span class="text-green-600 font-medium">
                                            Economia: ${Helpers.formatCurrency(this.getEconomiaProduto(produto))}
                                        </span>
                                    ` : ''}
                                </div>
                            </div>
                        </div>
                        <button onclick="comparacao.toggleProduto(${index})" class="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50">
                            <i data-lucide="chevron-down" class="w-5 h-5 transition-transform produto-chevron-${index}"></i>
                        </button>
                    </div>
                </div>

                <!-- Comparação de Preços -->
                <div id="produto-details-${index}" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
                    ${produto.precos.map((preco, precoIndex) => `
                        <div class="relative p-4 rounded-lg border-2 transition-all duration-200 hover:shadow-md ${
                            precoIndex === 0 
                                ? 'border-green-300 bg-green-50 transform scale-105' 
                                : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                        }">
                            ${precoIndex === 0 ? `
                                <div class="absolute -top-2 left-4">
                                    <span class="bg-green-500 text-white px-2 py-1 text-xs font-bold rounded-full">
                                        🏆 MELHOR OFERTA
                                    </span>
                                </div>
                            ` : ''}
                            
                            <!-- Fornecedor -->
                            <div class="flex items-center justify-between mb-3">
                                <h4 class="font-semibold text-gray-900">${preco.fornecedor_nome}</h4>
                                <div class="flex items-center space-x-2">
                                    <div class="flex items-center space-x-1">
                                        <i data-lucide="star" class="w-4 h-4 text-yellow-400 fill-current"></i>
                                        <span class="text-sm font-medium">${preco.rating}</span>
                                    </div>
                                    ${preco.faz_entrega ? 
                                        '<i data-lucide="truck" class="w-4 h-4 text-green-600" title="Faz entrega"></i>' : 
                                        '<i data-lucide="map-pin" class="w-4 h-4 text-red-600" title="Apenas retirada"></i>'
                                    }
                                </div>
                            </div>

                            <!-- Preços -->
                            <div class="space-y-2">
                                <div class="flex justify-between items-center">
                                    <span class="text-sm text-gray-600">Preço por ${preco.unidade_venda}:</span>
                                    <span class="font-medium">${Helpers.formatCurrency(preco.preco)}</span>
                                </div>
                                <div class="flex justify-between items-center">
                                    <span class="text-sm text-gray-600">Preço unitário:</span>
                                    <span class="font-bold text-lg ${precoIndex === 0 ? 'text-green-600' : 'text-gray-900'}">
                                        ${Helpers.formatCurrency(preco.preco_unitario)}
                                    </span>
                                </div>
                                <div class="flex justify-between items-center">
                                    <span class="text-sm text-gray-600">Unidades por ${preco.unidade_venda}:</span>
                                    <span class="text-sm font-medium">${preco.quantidade_unidades}</span>
                                </div>
                                <div class="flex justify-between items-center">
                                    <span class="text-sm text-gray-600">Última atualização:</span>
                                    <span class="text-xs text-gray-500">${Helpers.formatRelativeDate(preco.ultima_atualizacao)}</span>
                                </div>
                            </div>

                            <!-- Ações -->
                            <div class="mt-4 flex space-x-2">
                                <button onclick="comparacao.contactFornecedor(${preco.fornecedor_id})" class="flex-1 btn-secondary text-sm py-2">
                                    <i data-lucide="phone" class="w-4 h-4"></i>
                                    <span>Contato</span>
                                </button>
                                ${precoIndex === 0 ? `
                                    <button onclick="comparacao.addToCart('${produto.nome}', ${preco.fornecedor_id})" class="flex-1 bg-green-600 text-white rounded-lg px-3 py-2 text-sm font-medium hover:bg-green-700 transition-colors flex items-center justify-center space-x-1">
                                        <i data-lucide="shopping-cart" class="w-4 h-4"></i>
                                        <span>Escolher</span>
                                    </button>
                                ` : ''}
                            </div>

                            <!-- Badge de comparação -->
                            ${precoIndex > 0 ? `
                                <div class="mt-3 text-center">
                                    <span class="text-xs px-2 py-1 bg-red-100 text-red-700 rounded-full">
                                        +${Helpers.formatCurrency(preco.preco_unitario - produto.precos[0].preco_unitario)} mais caro
                                    </span>
                                </div>
                            ` : ''}
                        </div>
                    `).join('')}
                </div>

                <!-- Footer com resumo -->
                <div class="px-6 py-4 bg-gray-50 border-t border-gray-200">
                    <div class="flex flex-wrap items-center justify-between gap-4 text-sm">
                        <div class="flex items-center space-x-4">
                            <span class="text-gray-600">
                                Diferença de preço: 
                                <strong class="text-red-600">
                                    ${Helpers.formatCurrency(produto.precos[produto.precos.length - 1]?.preco_unitario - produto.precos[0]?.preco_unitario)}
                                </strong>
                            </span>
                            <span class="text-gray-600">
                                Melhor: <strong class="text-green-600">${produto.precos[0]?.fornecedor_nome}</strong>
                            </span>
                        </div>
                        <div class="flex space-x-2">
                            <button onclick="produtos.showAddPrecoModal(${produto.id})" class="text-blue-600 hover:text-blue-700 text-sm font-medium">
                                + Adicionar preço
                            </button>
                            <button onclick="comparacao.shareProduto(${produto.id})" class="text-gray-600 hover:text-gray-700 text-sm">
                                <i data-lucide="share-2" class="w-4 h-4"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    renderEmpty() {
        return `
            <div class="text-center py-12">
                <div class="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i data-lucide="trending-down" class="w-12 h-12 text-gray-400"></i>
                </div>
                <h3 class="text-lg font-medium text-gray-900 mb-2">
                    ${this.searchTerm ? 'Nenhuma comparação encontrada' : 'Nenhuma comparação disponível'}
                </h3>
                <p class="text-gray-600 mb-6">
                    ${this.searchTerm ? 
                        `Não encontramos produtos com o termo "${this.searchTerm}"` : 
                        'Adicione produtos e preços para começar a comparar'
                    }
                </p>
                ${!this.searchTerm ? `
                    <div class="flex justify-center space-x-4">
                        <button onclick="app.navigateTo('produtos')" class="btn-primary">
                            <i data-lucide="package" class="w-5 h-5"></i>
                            <span>Gerenciar Produtos</span>
                        </button>
                        <button onclick="app.navigateTo('fornecedores')" class="btn-secondary">
                            <i data-lucide="users" class="w-5 h-5"></i>
                            <span>Gerenciar Fornecedores</span>
                        </button>
                    </div>
                ` : ''}
            </div>
        `;
    }

    renderError() {
        return `
            <div class="text-center py-12">
                <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i data-lucide="alert-triangle" class="w-8 h-8 text-red-600"></i>
                </div>
                <h3 class="text-lg font-medium text-gray-900 mb-2">Erro ao carregar comparações</h3>
                <p class="text-gray-600 mb-4">Não foi possível carregar os dados de comparação.</p>
                <button onclick="comparacao.refresh()" class="btn-primary">
                    <i data-lucide="refresh-cw" class="w-4 h-4"></i>
                    <span>Tentar novamente</span>
                </button>
            </div>
        `;
    }

    toggleProduto(index) {
        const details = document.getElementById(`produto-details-${index}`);
        const chevron = document.querySelector(`.produto-chevron-${index}`);
        
        if (details.style.display === 'none') {
            details.style.display = 'grid';
            chevron.style.transform = 'rotate(0deg)';
        } else {
            details.style.display = 'none';
            chevron.style.transform = 'rotate(-90deg)';
        }
    }

    handleSearch(term) {
        this.searchTerm = term.toLowerCase();
        this.applyFilters();
    }

    toggleShowOnlyWithPrices(checked) {
        this.showOnlyWithPrices = checked;
        this.applyFilters();
    }

    handleSort(value) {
        const [field, direction] = value.split('-');
        this.sortBy = field;
        this.sortDirection = direction;
        
        this.filteredComparacoes = this.sortComparacoes(this.filteredComparacoes, field, direction);
        this.updateContainer();
    }

    sortComparacoes(comparacoes, field, direction) {
        return comparacoes.sort((a, b) => {
            let aVal, bVal;
            
            switch (field) {
                case 'nome':
                    aVal = a.nome;
                    bVal = b.nome;
                    break;
                case 'economia':
                    aVal = this.getEconomiaProduto(a);
                    bVal = this.getEconomiaProduto(b);
                    break;
                case 'melhor_preco':
                    aVal = a.precos[0]?.preco_unitario || Infinity;
                    bVal = b.precos[0]?.preco_unitario || Infinity;
                    break;
                case 'total_fornecedores':
                    aVal = a.precos.length;
                    bVal = b.precos.length;
                    break;
                default:
                    aVal = a[field];
                    bVal = b[field];
            }
            
            if (direction === 'asc') {
                return aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
            } else {
                return aVal < bVal ? 1 : aVal > bVal ? -1 : 0;
            }
        });
    }

    applyFilters() {
        this.filteredComparacoes = this.produtoComparacoes.filter(produto => {
            const matchesSearch = !this.searchTerm || 
                produto.nome.toLowerCase().includes(this.searchTerm) ||
                produto.categoria.toLowerCase().includes(this.searchTerm);
            
            const hasPrecos = !this.showOnlyWithPrices || produto.precos.length > 0;
            
            return matchesSearch && hasPrecos;
        });
        
        // Aplicar ordenação atual
        if (this.sortBy) {
            this.filteredComparacoes = this.sortComparacoes(
                this.filteredComparacoes,
                this.sortBy,
                this.sortDirection
            );
        }
        
        this.updateContainer();
    }

    updateContainer() {
        const container = document.getElementById('comparacoes-container');
        if (container) {
            container.innerHTML = this.renderComparacoes();
            if (window.lucide) {
                lucide.createIcons();
            }
        }
    }

    getEconomiaProduto(produto) {
        if (produto.precos.length < 2) return 0;
        const menorPreco = produto.precos[0].preco_unitario;
        const maiorPreco = produto.precos[produto.precos.length - 1].preco_unitario;
        return maiorPreco - menorPreco;
    }

    getTotalEconomia() {
        const total = this.produtoComparacoes.reduce((sum, produto) => {
            return sum + this.getEconomiaProduto(produto);
        }, 0);
        return Helpers.formatCurrency(total);
    }

    getMelhorFornecedor() {
        const fornecedorCount = {};
        
        this.produtoComparacoes.forEach(produto => {
            if (produto.precos.length > 0) {
                const melhorFornecedor = produto.precos[0].fornecedor_nome;
                fornecedorCount[melhorFornecedor] = (fornecedorCount[melhorFornecedor] || 0) + 1;
            }
        });
        
        const melhor = Object.keys(fornecedorCount).reduce((a, b) => 
            fornecedorCount[a] > fornecedorCount[b] ? a : b, ''
        );
        
        return melhor || 'N/A';
    }

    async contactFornecedor(fornecedorId) {
        Toast.info('Redirecionando para informações do fornecedor...');
        if (window.app) {
            app.navigateTo('fornecedores');
            // Aqui poderia adicionar lógica para destacar o fornecedor específico
        }
    }

    addToCart(produtoNome, fornecedorId) {
        Toast.success(`"${produtoNome}" adicionado à lista de compras!`);
        // Implementar lógica de carrinho de compras
    }

    async shareProduto(produtoId) {
        const produto = this.produtoComparacoes.find(p => p.id === produtoId);
        if (!produto) return;
        
        const shareText = `Comparação de preços - ${produto.nome}:
${produto.precos.map((p, i) => 
    `${i + 1}. ${p.fornecedor_nome}: ${Helpers.formatCurrency(p.preco_unitario)}/un ${p.faz_entrega ? '🚚' : '📍'}`
).join('\n')}`;

        try {
            if (navigator.share) {
                await navigator.share({
                    title: `Comparação - ${produto.nome}`,
                    text: shareText
                });
            } else {
                await Helpers.copyToClipboard(shareText);
                Toast.success('Comparação copiada para a área de transferência!');
            }
        } catch (error) {
            Toast.error('Erro ao compartilhar');
        }
    }

    exportComparison() {
        const exportData = this.filteredComparacoes.map(produto => ({
            produto: produto.nome,
            categoria: produto.categoria,
            fornecedores: produto.precos.map(p => ({
                fornecedor: p.fornecedor_nome,
                preco_unitario: p.preco_unitario,
                preco_total: p.preco,
                unidade_venda: p.unidade_venda,
                quantidade_unidades: p.quantidade_unidades,
                faz_entrega: p.faz_entrega,
                rating: p.rating
            })),
            melhor_preco: produto.precos[0]?.preco_unitario,
            melhor_fornecedor: produto.precos[0]?.fornecedor_nome,
            economia_maxima: this.getEconomiaProduto(produto)
        }));

        Helpers.downloadJSON(exportData, `comparacao-precos-${new Date().toISOString().split('T')[0]}.json`);
        Toast.success('Comparação exportada com sucesso!');
    }

    async refresh() {
        try {
            await this.loadComparacoes();
            this.filteredComparacoes = [...this.produtoComparacoes];
            if (window.app) {
                app.renderCurrentTab();
            }
            Toast.success('Comparação atualizada!');
        } catch (error) {
            Toast.error('Erro ao atualizar comparação');
        }
    }

    afterRender() {
        // Todos os produtos começam expandidos por padrão
        // Você pode modificar isso se quiser que comecem recolhidos
    }
}

// Instância global
window.comparacao = new Comparacao();
