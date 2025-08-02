class Dashboard {
    constructor() {
        this.stats = null;
        this.resumoCompras = null;
    }

    async render() {
        try {
            await this.loadData();
            
            return `
                <div class="space-y-8 animate-fade-in">
                    <!-- Stats Cards -->
                    ${this.renderStatsCards()}
                    
                    <!-- Charts Row -->
                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <!-- Melhores Ofertas -->
                        ${this.renderMelhoresOfertas()}
                        
                        <!-- Top Fornecedores -->
                        ${this.renderTopFornecedores()}
                    </div>
                    
                    <!-- Resumo de Compras -->
                    ${this.renderResumoCompras()}
                </div>
            `;
        } catch (error) {
            console.error('Erro ao renderizar dashboard:', error);
            return this.renderError();
        }
    }

    async loadData() {
        try {
            const [stats, resumoCompras] = await Promise.all([
                api.getDashboardStats(),
                api.getResumoCompras()
            ]);
            
            this.stats = stats;
            this.resumoCompras = resumoCompras;
        } catch (error) {
            console.error('Erro ao carregar dados do dashboard:', error);
            throw error;
        }
    }

    renderStatsCards() {
        if (!this.stats) return this.renderSkeleton();
        
        const cards = [
            {
                title: 'Fornecedores',
                value: this.stats.totalFornecedores,
                icon: 'users',
                color: 'blue',
                trend: null
            },
            {
                title: 'Produtos',
                value: this.stats.totalProdutos,
                icon: 'package',
                color: 'green',
                trend: null
            },
            {
                title: 'Com Entrega',
                value: this.stats.fornecedoresComEntrega,
                icon: 'truck',
                color: 'purple',
                trend: null
            },
            {
                title: 'Economia Mensal',
                value: Helpers.formatCurrency(this.stats.economiaMensal),
                icon: 'trending-down',
                color: 'green',
                trend: '+15%'
            }
        ];

        return `
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                ${cards.map((card, index) => `
                    <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-200 card-hover animate-slide-up" style="animation-delay: ${index * 0.1}s">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-sm font-medium text-gray-600">${card.title}</p>
                                <p class="text-3xl font-bold text-gray-900 counter" data-value="${typeof card.value === 'string' ? '0' : card.value}">${card.value}</p>
                                ${card.trend ? `<p class="text-sm text-green-600 font-medium">${card.trend} vs mês anterior</p>` : ''}
                            </div>
                            <div class="w-12 h-12 bg-${card.color}-100 rounded-lg flex items-center justify-center">
                                <i data-lucide="${card.icon}" class="w-6 h-6 text-${card.color}-600"></i>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    renderMelhoresOfertas() {
        if (!this.stats || !this.stats.melhoresOfertas) return this.renderSkeleton();
        
        return `
            <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div class="flex items-center justify-between mb-6">
                    <h3 class="text-lg font-semibold text-gray-900">Melhores Ofertas</h3>
                    <button class="text-blue-600 hover:text-blue-700 text-sm font-medium">Ver todas</button>
                </div>
                <div class="space-y-4">
                    ${this.stats.melhoresOfertas.length > 0 ? 
                        this.stats.melhoresOfertas.map((oferta, index) => `
                            <div class="flex items-center justify-between p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border border-green-200 animate-slide-up" style="animation-delay: ${index * 0.1}s">
                                <div class="flex items-center space-x-4">
                                    <div class="w-12 h-12 bg-white rounded-lg flex items-center justify-center shadow-sm">
                                        <i data-lucide="package" class="w-6 h-6 text-gray-600"></i>
                                    </div>
                                    <div>
                                        <h4 class="font-medium text-gray-900">${oferta.produto_nome}</h4>
                                        <div class="flex items-center space-x-2 text-sm">
                                            <span class="text-gray-600">${oferta.fornecedor_nome}</span>
                                            ${oferta.faz_entrega ? 
                                                '<i data-lucide="truck" class="w-4 h-4 text-green-600"></i>' : 
                                                '<i data-lucide="map-pin" class="w-4 h-4 text-red-600"></i>'
                                            }
                                        </div>
                                    </div>
                                </div>
                                <div class="text-right">
                                    <p class="text-lg font-bold text-green-600">${Helpers.formatCurrency(oferta.preco_unitario)}/un</p>
                                    <p class="text-sm text-gray-500">${oferta.unidade_venda} - ${Helpers.formatCurrency(oferta.preco)}</p>
                                    <p class="text-xs text-green-600 font-medium">Economia: ${Helpers.formatCurrency(oferta.economia_unitaria)}</p>
                                </div>
                            </div>
                        `).join('') :
                        '<p class="text-gray-500 text-center py-8">Nenhuma oferta encontrada</p>'
                    }
                </div>
            </div>
        `;
    }

    renderTopFornecedores() {
        if (!this.stats || !this.stats.topFornecedores) return this.renderSkeleton();
        
        return `
            <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div class="flex items-center justify-between mb-6">
                    <h3 class="text-lg font-semibold text-gray-900">Top Fornecedores</h3>
                    <button class="text-blue-600 hover:text-blue-700 text-sm font-medium">Ver todos</button>
                </div>
                <div class="space-y-4">
                    ${this.stats.topFornecedores.length > 0 ?
                        this.stats.topFornecedores.map((fornecedor, index) => `
                            <div class="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors animate-slide-up" style="animation-delay: ${index * 0.1}s">
                                <div class="flex items-center space-x-4">
                                    <div class="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center text-white font-bold">
                                        ${index + 1}
                                    </div>
                                    <div>
                                        <h4 class="font-medium text-gray-900">${fornecedor.nome}</h4>
                                        <p class="text-sm text-gray-500">${fornecedor.total_produtos} produtos</p>
                                    </div>
                                </div>
                                <div class="flex items-center space-x-4">
                                    <div class="flex items-center space-x-1">
                                        <i data-lucide="star" class="w-4 h-4 text-yellow-400 fill-current"></i>
                                        <span class="text-sm font-medium">${fornecedor.rating}</span>
                                    </div>
                                    ${fornecedor.faz_entrega ? 
                                        '<i data-lucide="truck" class="w-4 h-4 text-green-600"></i>' : 
                                        '<i data-lucide="map-pin" class="w-4 h-4 text-red-600"></i>'
                                    }
                                </div>
                            </div>
                        `).join('') :
                        '<p class="text-gray-500 text-center py-8">Nenhum fornecedor encontrado</p>'
                    }
                </div>
            </div>
        `;
    }

    renderResumoCompras() {
        if (!this.resumoCompras) return this.renderSkeleton();
        
        return `
            <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div class="flex items-center justify-between mb-6">
                    <h3 class="text-lg font-semibold text-gray-900">Resumo de Compras</h3>
                    <div class="flex space-x-2">
                        <button onclick="dashboard.exportData()" class="btn-secondary">
                            <i data-lucide="download" class="w-4 h-4"></i>
                            <span>Exportar</span>
                        </button>
                        <button onclick="dashboard.refreshData()" class="btn-secondary">
                            <i data-lucide="refresh-cw" class="w-4 h-4"></i>
                            <span>Atualizar</span>
                        </button>
                    </div>
                </div>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Produto</th>
                                <th>Categoria</th>
                                <th>Melhor Preço</th>
                                <th>Fornecedores</th>
                                <th>Economia</th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${this.resumoCompras.length > 0 ?
                                this.resumoCompras.map(item => `
                                    <tr>
                                        <td>
                                            <div class="flex items-center space-x-3">
                                                <div class="w-8 h-8 bg-gradient-to-r from-green-400 to-blue-500 rounded-lg flex items-center justify-center">
                                                    <i data-lucide="package" class="w-4 h-4 text-white"></i>
                                                </div>
                                                <span class="font-medium text-gray-900">${item.produto}</span>
                                            </div>
                                        </td>
                                        <td>
                                            <span class="status-tag info">${item.categoria}</span>
                                        </td>
                                        <td>
                                            <div>
                                                <span class="font-semibold text-green-600">${Helpers.formatCurrency(item.melhor_preco)}</span>
                                                <p class="text-sm text-gray-500">${item.melhor_fornecedor}</p>
                                                ${item.melhor_faz_entrega ? 
                                                    '<i data-lucide="truck" class="w-3 h-3 text-green-600 inline"></i>' : 
                                                    '<i data-lucide="map-pin" class="w-3 h-3 text-red-600 inline"></i>'
                                                }
                                            </div>
                                        </td>
                                        <td class="text-gray-600">${item.total_fornecedores}</td>
                                        <td>
                                            <span class="text-green-600 font-medium">
                                                ${Helpers.formatCurrency(item.pior_preco - item.melhor_preco)}
                                            </span>
                                        </td>
                                        <td>
                                            <div class="flex space-x-2">
                                                <button onclick="app.navigateTo('comparacao')" class="p-2 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50">
                                                    <i data-lucide="eye" class="w-4 h-4"></i>
                                                </button>
                                                <button onclick="dashboard.addToCart('${item.produto}')" class="p-2 text-gray-400 hover:text-green-600 rounded-lg hover:bg-green-50">
                                                    <i data-lucide="shopping-cart" class="w-4 h-4"></i>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                `).join('') :
                                '<tr><td colspan="6" class="text-center py-8 text-gray-500">Nenhum dado encontrado</td></tr>'
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    renderSkeleton() {
        return `
            <div class="space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
                    ${Array(4).fill(0).map(() => `
                        <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                            <div class="skeleton h-4 w-24 mb-2"></div>
                            <div class="skeleton h-8 w-16 mb-1"></div>
                            <div class="skeleton h-3 w-20"></div>
                        </div>
                    `).join('')}
                </div>
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    ${Array(2).fill(0).map(() => `
                        <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                            <div class="skeleton h-6 w-32 mb-4"></div>
                            <div class="space-y-3">
                                ${Array(3).fill(0).map(() => `
                                    <div class="skeleton h-16 w-full rounded-lg"></div>
                                `).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    renderError() {
        return `
            <div class="text-center py-12">
                <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i data-lucide="alert-triangle" class="w-8 h-8 text-red-600"></i>
                </div>
                <h3 class="text-lg font-medium text-gray-900 mb-2">Erro ao carregar dashboard</h3>
                <p class="text-gray-600 mb-4">Não foi possível carregar os dados do dashboard.</p>
                <button onclick="dashboard.refreshData()" class="btn-primary">
                    <i data-lucide="refresh-cw" class="w-4 h-4"></i>
                    <span>Tentar novamente</span>
                </button>
            </div>
        `;
    }

    async refreshData() {
        try {
            await this.loadData();
            if (window.app) {
                app.renderCurrentTab();
            }
            Toast.success('Dados atualizados com sucesso!');
        } catch (error) {
            Toast.error('Erro ao atualizar dados');
        }
    }

    exportData() {
        if (this.resumoCompras) {
            Helpers.downloadJSON(this.resumoCompras, `resumo-compras-${new Date().toISOString().split('T')[0]}.json`);
            Toast.success('Dados exportados com sucesso!');
        }
    }

    addToCart(produto) {
        Toast.info(`Produto "${produto}" adicionado à lista de compras!`);
    }

    afterRender() {
        // Animar contadores
        document.querySelectorAll('.counter[data-value]').forEach(counter => {
            const value = counter.dataset.value;
            if (value && !isNaN(value)) {
                Helpers.animateCounter(counter, parseInt(value));
            }
        });
    }
}

// Instância global
window.dashboard = new Dashboard();
