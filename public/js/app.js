class App {
    constructor() {
        this.currentTab = 'dashboard';
        this.components = {};
        this.isLoading = false;
    }

    async init() {
        try {
            // Inicializar componentes básicos primeiro
            this.initializeBasicComponents();
            
            // Setup event listeners
            this.setupEventListeners();

            // Inicializar icons do Lucide
            if (window.lucide) {
                lucide.createIcons();
            }

            // Esconder loading screen
            setTimeout(() => {
                const loading = document.getElementById('loading');
                if (loading) {
                    loading.style.display = 'none';
                }
            }, 1000);

            // Carregar tab inicial
            await this.renderCurrentTab();

            console.log('🚀 ComprasFácil iniciado com sucesso!');
        } catch (error) {
            console.error('Erro ao inicializar aplicação:', error);
            this.showError('Erro ao inicializar aplicação');
        }
    }

    initializeBasicComponents() {
        // Componentes básicos com fallback
        this.components = {
            dashboard: window.dashboard || new BasicDashboard(),
            fornecedores: window.fornecedores || new BasicFornecedores(),
            produtos: window.produtos || new BasicProdutos(),
            comparacao: window.comparacao || new BasicComparacao()
        };
    }

    setupEventListeners() {
        // Navigation tabs
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                const tabName = tab.dataset.tab;
                this.navigateTo(tabName);
            });
        });

        // Search global
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            const debouncedSearch = Helpers.debounce((term) => {
                this.handleGlobalSearch(term);
            }, 300);

            searchInput.addEventListener('input', (e) => {
                debouncedSearch(e.target.value);
            });
        }

        // Refresh button
        const refreshBtn = document.getElementById('refreshBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.refreshCurrentTab();
            });
        }

        // Event delegation para formulários dinâmicos
        document.addEventListener('submit', (e) => {
            // Formulário de fornecedor
            if (e.target.id === 'fornecedor-form') {
                e.preventDefault();
                if (window.fornecedores && window.fornecedores.handleSubmit) {
                    window.fornecedores.handleSubmit(e);
                }
            }
            // Formulário de produto
            else if (e.target.id === 'produto-form') {
                e.preventDefault();
                if (window.produtos && window.produtos.handleSubmit) {
                    window.produtos.handleSubmit(e);
                }
            }
            // Formulário de preço
            else if (e.target.id === 'preco-form') {
                e.preventDefault();
                if (window.produtos && window.produtos.handleSubmit) {
                    window.produtos.handleSubmit(e);
                }
            }
        });

        // Event delegation para cliques dinâmicos
        document.addEventListener('click', (e) => {
            // Fechar modal ao clicar no overlay
            if (e.target.classList.contains('modal-overlay')) {
                Modal.hide(e.target.id);
            }
        });

        // Keyboard shortcuts (removidos os atalhos de números)
        document.addEventListener('keydown', (e) => {
            // Apenas ESC para fechar modais
            if (e.key === 'Escape') {
                const modals = document.querySelectorAll('.modal-overlay');
                modals.forEach(modal => modal.remove());
            }
        });

        // Handle online/offline status
        window.addEventListener('online', () => {
            Toast.success('Conexão restaurada!');
        });

        window.addEventListener('offline', () => {
            Toast.warning('Sem conexão com a internet');
        });
    }

    async navigateTo(tabName) {
        if (this.isLoading || tabName === this.currentTab) return;

        try {
            // Update tab UI
            this.updateTabUI(tabName);
            
            // Update current tab
            this.currentTab = tabName;
            
            // Render new content
            await this.renderCurrentTab();
            
            // Update URL without reload
            this.updateURL(tabName);

        } catch (error) {
            console.error(`Erro ao navegar para ${tabName}:`, error);
            Toast.error(`Erro ao carregar ${tabName}`);
        }
    }

    updateTabUI(activeTab) {
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.tab === activeTab) {
                tab.classList.add('active');
            }
        });
    }

    updateURL(tabName) {
        try {
            const url = new URL(window.location);
            url.searchParams.set('tab', tabName);
            window.history.replaceState({ tab: tabName }, '', url);
        } catch (error) {
            // Ignore URL update errors
        }
    }

    async renderCurrentTab() {
        if (this.isLoading) return;

        const contentElement = document.getElementById('content');
        if (!contentElement) return;

        this.isLoading = true;

        try {
            // Show loading state
            contentElement.innerHTML = this.renderLoading();

            // Get component
            const component = this.components[this.currentTab];
            if (!component) {
                throw new Error(`Componente não encontrado: ${this.currentTab}`);
            }

            // Render component
            const content = await component.render();
            contentElement.innerHTML = content;

            // Initialize icons
            if (window.lucide) {
                lucide.createIcons();
            }

            // Call afterRender if exists
            if (component.afterRender) {
                component.afterRender();
            }

            // Update document title
            this.updateTitle();

        } catch (error) {
            console.error('Erro ao renderizar tab:', error);
            contentElement.innerHTML = this.renderError(error.message);
        } finally {
            this.isLoading = false;
        }
    }

    renderLoading() {
        return `
            <div class="flex items-center justify-center py-12">
                <div class="text-center">
                    <div class="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
                    <p class="text-gray-600">Carregando...</p>
                </div>
            </div>
        `;
    }

    renderError(message) {
        return `
            <div class="text-center py-12">
                <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i data-lucide="alert-triangle" class="w-8 h-8 text-red-600"></i>
                </div>
                <h3 class="text-lg font-medium text-gray-900 mb-2">Ops! Algo deu errado</h3>
                <p class="text-gray-600 mb-4">${message || 'Erro desconhecido'}</p>
                <button onclick="app.renderCurrentTab()" class="btn-primary">
                    <i data-lucide="refresh-cw" class="w-4 h-4"></i>
                    <span>Tentar novamente</span>
                </button>
            </div>
        `;
    }

    updateTitle() {
        const titles = {
            dashboard: 'Dashboard - ComprasFácil',
            fornecedores: 'Fornecedores - ComprasFácil',
            produtos: 'Produtos - ComprasFácil',
            comparacao: 'Comparação de Preços - ComprasFácil'
        };
        document.title = titles[this.currentTab] || 'ComprasFácil';
    }

    async refreshCurrentTab() {
        const refreshBtn = document.getElementById('refreshBtn');
        if (refreshBtn) {
            const icon = refreshBtn.querySelector('i');
            if (icon) {
                icon.style.animation = 'spin 1s linear infinite';
                
                setTimeout(() => {
                    icon.style.animation = '';
                }, 1000);
            }
        }

        const component = this.components[this.currentTab];
        if (component && component.refresh) {
            await component.refresh();
        } else {
            await this.renderCurrentTab();
        }
    }

    handleGlobalSearch(term) {
        const component = this.components[this.currentTab];
        if (component && component.handleSearch) {
            component.handleSearch(term);
        }
    }

    showError(message, duration = 5000) {
        Toast.error(message, duration);
    }

    showSuccess(message, duration = 3000) {
        Toast.success(message, duration);
    }

    showInfo(message, duration = 4000) {
        Toast.info(message, duration);
    }

    // Inicializar app baseado na URL
    initFromURL() {
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const tab = urlParams.get('tab');
            
            if (tab && this.components[tab]) {
                this.currentTab = tab;
                this.updateTabUI(tab);
            }
        } catch (error) {
            // Ignore URL parsing errors
        }
    }
}

// Componentes básicos de fallback
class BasicDashboard {
    async render() {
        return `
            <div class="space-y-8 animate-fade-in">
                <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div class="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-sm font-medium text-gray-600">Sistema</p>
                                <p class="text-3xl font-bold text-green-600">Online</p>
                            </div>
                            <div class="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                                <i data-lucide="check-circle" class="w-6 h-6 text-green-600"></i>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
                    <div class="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <i data-lucide="shopping-cart" class="w-8 h-8 text-blue-600"></i>
                    </div>
                    <h3 class="text-xl font-semibold text-gray-900 mb-2">Bem-vindo ao ComprasFácil!</h3>
                    <p class="text-gray-600 mb-6">Sistema de controle de compras funcionando perfeitamente.</p>
                    <div class="flex justify-center space-x-4">
                        <button onclick="app.navigateTo('fornecedores')" class="btn-primary">
                            <i data-lucide="users" class="w-5 h-5"></i>
                            <span>Gerenciar Fornecedores</span>
                        </button>
                        <button onclick="app.navigateTo('produtos')" class="btn-secondary">
                            <i data-lucide="package" class="w-5 h-5"></i>
                            <span>Gerenciar Produtos</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
}

class BasicFornecedores {
    async render() {
        return `
            <div class="space-y-6 animate-fade-in">
                <div class="flex justify-between items-center">
                    <h2 class="text-2xl font-bold text-gray-900">Fornecedores</h2>
                    <button class="btn-primary" onclick="Toast.info('Funcionalidade em desenvolvimento')">
                        <i data-lucide="plus" class="w-5 h-5"></i>
                        <span>Novo Fornecedor</span>
                    </button>
                </div>
                
                <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
                    <i data-lucide="users" class="w-16 h-16 text-gray-300 mx-auto mb-4"></i>
                    <h3 class="text-lg font-medium text-gray-900 mb-2">Módulo de Fornecedores</h3>
                    <p class="text-gray-600">Funcionalidade carregando...</p>
                </div>
            </div>
        `;
    }
}

class BasicProdutos {
    async render() {
        return `
            <div class="space-y-6 animate-fade-in">
                <div class="flex justify-between items-center">
                    <h2 class="text-2xl font-bold text-gray-900">Produtos</h2>
                    <button class="btn-primary" onclick="Toast.info('Funcionalidade em desenvolvimento')">
                        <i data-lucide="plus" class="w-5 h-5"></i>
                        <span>Novo Produto</span>
                    </button>
                </div>
                
                <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
                    <i data-lucide="package" class="w-16 h-16 text-gray-300 mx-auto mb-4"></i>
                    <h3 class="text-lg font-medium text-gray-900 mb-2">Módulo de Produtos</h3>
                    <p class="text-gray-600">Funcionalidade carregando...</p>
                </div>
            </div>
        `;
    }
}

class BasicComparacao {
    async render() {
        return `
            <div class="space-y-6 animate-fade-in">
                <div class="flex justify-between items-center">
                    <h2 class="text-2xl font-bold text-gray-900">Comparação de Preços</h2>
                </div>
                
                <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
                    <i data-lucide="trending-down" class="w-16 h-16 text-gray-300 mx-auto mb-4"></i>
                    <h3 class="text-lg font-medium text-gray-900 mb-2">Comparação de Preços</h3>
                    <p class="text-gray-600">Funcionalidade carregando...</p>
                </div>
            </div>
        `;
    }
}

// Inicializar aplicação quando DOM estiver pronto
document.addEventListener('DOMContentLoaded', async () => {
    window.app = new App();
    
    // Inicializar baseado na URL
    app.initFromURL();
    
    // Inicializar aplicação
    await app.init();
    
    // Adicionar listener para mudanças de URL (botão voltar/avançar)
    window.addEventListener('popstate', (event) => {
        if (event.state && event.state.tab) {
            app.navigateTo(event.state.tab);
        }
    });
});

// Tratar erros globais
window.addEventListener('error', (event) => {
    console.error('Erro global:', event.error);
    if (window.Toast) {
        Toast.error('Ocorreu um erro inesperado');
    }
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('Promise rejeitada:', event.reason);
    if (window.Toast) {
        Toast.error('Erro de conexão ou processamento');
    }
    event.preventDefault();
});
