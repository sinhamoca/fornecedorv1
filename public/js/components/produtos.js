class Produtos {
    constructor() {
        this.produtos = [];
        this.fornecedores = [];
        this.filteredProdutos = [];
        this.searchTerm = '';
        this.selectedCategory = '';
        this.sortBy = 'nome';
        this.sortDirection = 'asc';
        this.editingId = null;
    }

    async render() {
        try {
            await Promise.all([
                this.loadProdutos(),
                this.loadFornecedores()
            ]);
            this.filteredProdutos = [...this.produtos];
            
            return `
                <div class="space-y-6 animate-fade-in">
                    <!-- Header -->
                    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <h2 class="text-2xl font-bold text-gray-900">Produtos</h2>
                            <p class="text-gray-600">Gerencie seus produtos e preços</p>
                        </div>
                        <div class="flex space-x-2">
                            <button onclick="produtos.showCreateModal()" class="btn-primary">
                                <i data-lucide="plus" class="w-5 h-5"></i>
                                <span>Novo Produto</span>
                            </button>
                            <button onclick="produtos.showAddPrecoModal()" class="btn-secondary">
                                <i data-lucide="dollar-sign" class="w-5 h-5"></i>
                                <span>Adicionar Preço</span>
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
                                        onkeyup="produtos.handleSearch(this.value)"
                                    />
                                </div>
                            </div>
                            <div class="flex gap-2">
                                <select class="form-select" onchange="produtos.handleCategoryFilter(this.value)">
                                    <option value="">Todas as categorias</option>
                                    ${this.getCategories().map(cat => `
                                        <option value="${cat}">${cat}</option>
                                    `).join('')}
                                </select>
                                <select class="form-select" onchange="produtos.handleSort(this.value)">
                                    <option value="nome-asc">Nome (A-Z)</option>
                                    <option value="nome-desc">Nome (Z-A)</option>
                                    <option value="melhor_preco_unitario-asc">Menor Preço</option>
                                    <option value="melhor_preco_unitario-desc">Maior Preço</option>
                                    <option value="total_fornecedores-desc">Mais Fornecedores</option>
                                </select>
                            </div>
                        </div>
                        
                        <!-- Quick Stats -->
                        <div class="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
                            <span>Total: <strong>${this.produtos.length}</strong></span>
                            <span>Categorias: <strong>${this.getCategories().length}</strong></span>
                            <span>Com preços: <strong>${this.produtos.filter(p => p.total_fornecedores > 0).length}</strong></span>
                        </div>
                    </div>

                    <!-- Produtos Table -->
                    <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                        <div class="overflow-x-auto">
                            <table class="w-full">
                                <thead class="bg-gray-50 border-b border-gray-200">
                                    <tr>
                                        <th class="px-6 py-4 text-left text-sm font-medium text-gray-900">Produto</th>
                                        <th class="px-6 py-4 text-left text-sm font-medium text-gray-900">Categoria</th>
                                        <th class="px-6 py-4 text-left text-sm font-medium text-gray-900">Fornecedores</th>
                                        <th class="px-6 py-4 text-left text-sm font-medium text-gray-900">Melhor Preço</th>
                                        <th class="px-6 py-4 text-left text-sm font-medium text-gray-900">Unidade</th>
                                        <th class="px-6 py-4 text-left text-sm font-medium text-gray-900">Ações</th>
                                    </tr>
                                </thead>
                                <tbody id="produtos-tbody" class="divide-y divide-gray-200">
                                    ${this.renderProdutosRows()}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        } catch (error) {
            return this.renderError();
        }
    }

    async loadProdutos() {
        try {
            this.produtos = await api.getProdutos();
        } catch (error) {
            console.error('Erro ao carregar produtos:', error);
            throw error;
        }
    }

    async loadFornecedores() {
        try {
            this.fornecedores = await api.getFornecedores();
        } catch (error) {
            console.error('Erro ao carregar fornecedores:', error);
            throw error;
        }
    }

    renderProdutosRows() {
        if (this.filteredProdutos.length === 0) {
            return `
                <tr>
                    <td colspan="6" class="px-6 py-12 text-center">
                        <div class="flex flex-col items-center">
                            <i data-lucide="package" class="w-12 h-12 text-gray-300 mb-3"></i>
                            <h3 class="text-lg font-medium text-gray-900 mb-1">
                                ${this.searchTerm || this.selectedCategory ? 'Nenhum produto encontrado' : 'Nenhum produto cadastrado'}
                            </h3>
                            <p class="text-gray-500">
                                ${this.searchTerm || this.selectedCategory ? 
                                    'Tente ajustar os filtros de busca' : 
                                    'Comece adicionando seu primeiro produto'
                                }
                            </p>
                        </div>
                    </td>
                </tr>
            `;
        }

        return this.filteredProdutos.map((produto, index) => `
            <tr class="hover:bg-gray-50 transition-colors animate-slide-up" style="animation-delay: ${index * 0.05}s">
                <td class="px-6 py-4">
                    <div class="flex items-center space-x-3">
                        <div class="w-10 h-10 bg-gradient-to-r from-green-400 to-blue-500 rounded-lg flex items-center justify-center">
                            <i data-lucide="package" class="w-5 h-5 text-white"></i>
                        </div>
                        <div>
                            <p class="font-medium text-gray-900">${produto.nome}</p>
                            ${produto.descricao ? `<p class="text-sm text-gray-500">${Helpers.truncate(produto.descricao, 50)}</p>` : ''}
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4">
                    <span class="status-tag info">${produto.categoria || 'Sem categoria'}</span>
                </td>
                <td class="px-6 py-4">
                    <div class="flex items-center space-x-2">
                        <span class="text-sm text-gray-600">${produto.total_fornecedores || 0} fornecedores</span>
                        ${produto.total_fornecedores > 0 ? `
                            <button onclick="produtos.viewFornecedores(${produto.id})" class="text-blue-600 hover:text-blue-700">
                                <i data-lucide="eye" class="w-4 h-4"></i>
                            </button>
                        ` : ''}
                    </div>
                </td>
                <td class="px-6 py-4">
                    ${produto.melhor_preco_unitario ? `
                        <div>
                            <p class="font-medium text-green-600">${Helpers.formatCurrency(produto.melhor_preco_unitario)}/un</p>
                            <p class="text-sm text-gray-500">Melhor oferta</p>
                        </div>
                    ` : `
                        <span class="text-sm text-gray-400">Sem preços</span>
                    `}
                </td>
                <td class="px-6 py-4">
                    <span class="text-sm text-gray-600">${produto.unidade_base}</span>
                </td>
                <td class="px-6 py-4">
                    <div class="flex space-x-2">
                        <button onclick="produtos.viewDetails(${produto.id})" class="p-2 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors" title="Ver detalhes">
                            <i data-lucide="eye" class="w-4 h-4"></i>
                        </button>
                        <button onclick="produtos.showEditModal(${produto.id})" class="p-2 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors" title="Editar">
                            <i data-lucide="edit-3" class="w-4 h-4"></i>
                        </button>
                        <button onclick="produtos.showAddPrecoModal(${produto.id})" class="p-2 text-gray-400 hover:text-green-600 rounded-lg hover:bg-green-50 transition-colors" title="Adicionar preço">
                            <i data-lucide="dollar-sign" class="w-4 h-4"></i>
                        </button>
                        <button onclick="produtos.showDeleteModal(${produto.id}, '${produto.nome.replace(/'/g, "\\'")}')" class="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors" title="Excluir">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    getCategories() {
        const categories = [...new Set(this.produtos.map(p => p.categoria).filter(Boolean))];
        return categories.sort();
    }

    showCreateModal() {
        this.editingId = null;
        const content = this.renderProdutoForm();
        Modal.show(content, {
            title: 'Novo Produto',
            onClose: () => this.resetForm()
        });
    }

    async showEditModal(id) {
        try {
            const produto = await api.getProduto(id);
            this.editingId = id;
            const content = this.renderProdutoForm(produto);
            Modal.show(content, {
                title: 'Editar Produto',
                onClose: () => this.resetForm()
            });
        } catch (error) {
            Toast.error('Erro ao carregar dados do produto');
        }
    }

    renderProdutoForm(produto = null) {
        return `
            <form id="produto-form" class="p-6 space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Nome *</label>
                        <input
                            type="text"
                            name="nome"
                            value="${produto?.nome || ''}"
                            class="form-input"
                            placeholder="Nome do produto"
                            required
                        />
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Categoria</label>
                        <input
                            type="text"
                            name="categoria"
                            value="${produto?.categoria || ''}"
                            class="form-input"
                            placeholder="Ex: Descartáveis, Papel, etc."
                            list="categorias-list"
                        />
                        <datalist id="categorias-list">
                            ${this.getCategories().map(cat => `<option value="${cat}">`).join('')}
                        </datalist>
                    </div>
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Descrição</label>
                    <textarea
                        name="descricao"
                        class="form-input"
                        rows="3"
                        placeholder="Descrição detalhada do produto..."
                    >${produto?.descricao || ''}</textarea>
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Unidade Base</label>
                    <select name="unidade_base" class="form-select">
                        <option value="unidade" ${produto?.unidade_base === 'unidade' ? 'selected' : ''}>Unidade</option>
                        <option value="kg" ${produto?.unidade_base === 'kg' ? 'selected' : ''}>Quilograma (kg)</option>
                        <option value="litro" ${produto?.unidade_base === 'litro' ? 'selected' : ''}>Litro</option>
                        <option value="metro" ${produto?.unidade_base === 'metro' ? 'selected' : ''}>Metro</option>
                        <option value="peça" ${produto?.unidade_base === 'peça' ? 'selected' : ''}>Peça</option>
                    </select>
                </div>
                
                <div class="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                    <button type="button" onclick="Modal.hide()" class="btn-secondary">
                        Cancelar
                    </button>
                    <button type="submit" class="btn-primary">
                        <i data-lucide="save" class="w-4 h-4"></i>
                        <span>${produto ? 'Atualizar' : 'Salvar'}</span>
                    </button>
                </div>
            </form>
        `;
    }

    showAddPrecoModal(produtoId = null) {
        const content = this.renderPrecoForm(produtoId);
        Modal.show(content, {
            title: 'Adicionar/Atualizar Preço',
            size: 'max-w-lg'
        });
    }

    renderPrecoForm(produtoId = null) {
        const unidadesVenda = [
            'Unidade', 'Caixa', 'Pacote', 'Saco', 'Fardo', 'Pallet',
            'Kg', 'Litro', 'Metro', 'Rolo', 'Galão', 'Lata'
        ];

        return `
            <form id="preco-form" class="p-6 space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Produto *</label>
                    <select name="produto_id" class="form-select" ${produtoId ? 'disabled' : ''} required>
                        <option value="">Selecione um produto</option>
                        ${this.produtos.map(produto => `
                            <option value="${produto.id}" ${produto.id == produtoId ? 'selected' : ''}>
                                ${produto.nome}
                            </option>
                        `).join('')}
                    </select>
                    ${produtoId ? `<input type="hidden" name="produto_id" value="${produtoId}">` : ''}
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Fornecedor *</label>
                    <select name="fornecedor_id" class="form-select" required>
                        <option value="">Selecione um fornecedor</option>
                        ${this.fornecedores.map(fornecedor => `
                            <option value="${fornecedor.id}">
                                ${fornecedor.nome} ${fornecedor.faz_entrega ? '🚚' : '📍'}
                            </option>
                        `).join('')}
                    </select>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Preço *</label>
                        <div class="relative">
                            <span class="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">R$</span>
                            <input
                                type="number"
                                name="preco"
                                step="0.01"
                                min="0"
                                class="form-input pl-10"
                                placeholder="0,00"
                                required
                                onchange="produtos.calculateUnitPrice()"
                            />
                        </div>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Unidade de Venda *</label>
                        <select name="unidade_venda" class="form-select" required>
                            <option value="">Selecione</option>
                            ${unidadesVenda.map(unidade => `
                                <option value="${unidade}">${unidade}</option>
                            `).join('')}
                        </select>
                    </div>
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Quantidade de Unidades *</label>
                    <input
                        type="number"
                        name="quantidade_unidades"
                        min="1"
                        class="form-input"
                        placeholder="Ex: 100 (se caixa com 100 unidades)"
                        required
                        onchange="produtos.calculateUnitPrice()"
                    />
                    <p class="text-sm text-gray-500 mt-1">
                        Quantas unidades tem nesta embalagem/forma de venda
                    </p>
                </div>
                
                <div class="bg-gray-50 p-4 rounded-lg">
                    <div class="flex justify-between items-center">
                        <span class="text-sm font-medium text-gray-700">Preço por unidade:</span>
                        <span id="preco-unitario" class="text-lg font-bold text-green-600">R$ 0,00</span>
                    </div>
                </div>
                
                <div class="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                    <button type="button" onclick="Modal.hide()" class="btn-secondary">
                        Cancelar
                    </button>
                    <button type="submit" class="btn-primary">
                        <i data-lucide="save" class="w-4 h-4"></i>
                        <span>Salvar Preço</span>
                    </button>
                </div>
            </form>
        `;
    }

    calculateUnitPrice() {
        const form = document.getElementById('preco-form');
        if (!form) return;
        
        const preco = parseFloat(form.preco.value) || 0;
        const quantidade = parseInt(form.quantidade_unidades.value) || 1;
        const precoUnitario = preco / quantidade;
        
        const precoUnitarioElement = document.getElementById('preco-unitario');
        if (precoUnitarioElement) {
            precoUnitarioElement.textContent = Helpers.formatCurrency(precoUnitario);
        }
    }

    showDeleteModal(id, nome) {
        Modal.confirm(
            `Tem certeza que deseja remover o produto "${nome}"? Esta ação não pode ser desfeita e todos os preços associados também serão removidos.`,
            () => this.deleteProduto(id)
        );
    }

    async viewDetails(id) {
        try {
            const [produto, fornecedores] = await Promise.all([
                api.getProduto(id),
                api.getProdutoFornecedores(id)
            ]);
            
            const content = `
                <div class="p-6">
                    <div class="flex items-center space-x-4 mb-6">
                        <div class="w-16 h-16 bg-gradient-to-r from-green-400 to-blue-500 rounded-lg flex items-center justify-center">
                            <i data-lucide="package" class="w-8 h-8 text-white"></i>
                        </div>
                        <div>
                            <h3 class="text-xl font-semibold">${produto.nome}</h3>
                            <p class="text-gray-600">${produto.categoria || 'Sem categoria'}</p>
                        </div>
                    </div>
                    
                    ${produto.descricao ? `
                        <div class="mb-6">
                            <h4 class="font-medium text-gray-900 mb-2">Descrição</h4>
                            <p class="text-gray-600">${produto.descricao}</p>
                        </div>
                    ` : ''}
                    
                    <div class="mb-6">
                        <h4 class="font-medium text-gray-900 mb-3">
                            Preços por Fornecedor (${fornecedores.length})
                        </h4>
                        
                        ${fornecedores.length > 0 ? `
                            <div class="space-y-3 max-h-96 overflow-y-auto">
                                ${fornecedores.map((fornecedor, index) => `
                                    <div class="flex items-center justify-between p-4 border rounded-lg ${index === 0 ? 'border-green-300 bg-green-50' : 'border-gray-200'}">
                                        <div class="flex items-center space-x-3">
                                            <div class="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center text-white font-bold">
                                                ${index + 1}
                                            </div>
                                            <div>
                                                <h5 class="font-medium">${fornecedor.nome}</h5>
                                                <div class="flex items-center space-x-2 text-sm text-gray-600">
                                                    <span>${fornecedor.unidade_venda}</span>
                                                    <span>•</span>
                                                    <span>${fornecedor.quantidade_unidades} unidades</span>
                                                    ${fornecedor.faz_entrega ? 
                                                        '<i data-lucide="truck" class="w-4 h-4 text-green-600"></i>' : 
                                                        '<i data-lucide="map-pin" class="w-4 h-4 text-red-600"></i>'
                                                    }
                                                </div>
                                            </div>
                                        </div>
                                        <div class="text-right">
                                            <p class="font-bold text-lg ${index === 0 ? 'text-green-600' : 'text-gray-900'}">
                                                ${Helpers.formatCurrency(fornecedor.preco_unitario)}/un
                                            </p>
                                            <p class="text-sm text-gray-500">
                                                Total: ${Helpers.formatCurrency(fornecedor.preco)}
                                            </p>
                                            <p class="text-xs text-gray-400">
                                                Atualizado: ${Helpers.formatRelativeDate(fornecedor.ultima_atualizacao)}
                                            </p>
                                        </div>
                                        <button onclick="produtos.removePreco(${produto.id}, ${fornecedor.id})" class="ml-2 p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50">
                                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                                        </button>
                                    </div>
                                `).join('')}
                            </div>
                        ` : `
                            <div class="text-center py-8 text-gray-500">
                                <i data-lucide="dollar-sign" class="w-12 h-12 mx-auto mb-2 text-gray-300"></i>
                                <p>Nenhum preço cadastrado</p>
                                <button onclick="Modal.hide(); produtos.showAddPrecoModal(${produto.id})" class="mt-2 btn-primary">
                                    <i data-lucide="plus" class="w-4 h-4"></i>
                                    <span>Adicionar Preço</span>
                                </button>
                            </div>
                        `}
                    </div>
                    
                    <div class="flex justify-end space-x-2">
                        <button onclick="produtos.showAddPrecoModal(${produto.id})" class="btn-secondary">
                            <i data-lucide="plus" class="w-4 h-4"></i>
                            <span>Adicionar Preço</span>
                        </button>
                        <button onclick="produtos.showEditModal(${produto.id})" class="btn-secondary">
                            <i data-lucide="edit-3" class="w-4 h-4"></i>
                            <span>Editar Produto</span>
                        </button>
                    </div>
                </div>
            `;
            
            Modal.show(content, {
                title: `Detalhes - ${produto.nome}`,
                size: 'max-w-4xl'
            });
            
        } catch (error) {
            Toast.error('Erro ao carregar detalhes do produto');
        }
    }

    async viewFornecedores(id) {
        try {
            const fornecedores = await api.getProdutoFornecedores(id);
            const produto = this.produtos.find(p => p.id === id);
            
            const content = `
                <div class="p-6">
                    <div class="mb-4">
                        <h3 class="text-lg font-semibold">Fornecedores - ${produto.nome}</h3>
                        <p class="text-gray-600">${fornecedores.length} fornecedores com preços</p>
                    </div>
                    
                    ${fornecedores.length > 0 ? `
                        <div class="space-y-3 max-h-96 overflow-y-auto">
                            ${fornecedores.map((fornecedor, index) => `
                                <div class="flex items-center justify-between p-3 ${index === 0 ? 'bg-green-50 border border-green-200' : 'bg-gray-50'} rounded-lg">
                                    <div class="flex items-center space-x-3">
                                        <div class="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                                            ${index + 1}
                                        </div>
                                        <div>
                                            <h4 class="font-medium">${fornecedor.nome}</h4>
                                            <div class="flex items-center space-x-2 text-sm text-gray-600">
                                                <span>⭐ ${fornecedor.rating}</span>
                                                ${fornecedor.faz_entrega ? 
                                                    '<span class="text-green-600">🚚 Entrega</span>' : 
                                                    '<span class="text-red-600">📍 Retirada</span>'
                                                }
                                            </div>
                                        </div>
                                    </div>
                                    <div class="text-right">
                                        <p class="font-bold ${index === 0 ? 'text-green-600' : 'text-gray-900'}">
                                            ${Helpers.formatCurrency(fornecedor.preco_unitario)}/un
                                        </p>
                                        <p class="text-sm text-gray-500">${fornecedor.unidade_venda} - ${Helpers.formatCurrency(fornecedor.preco)}</p>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    ` : `
                        <div class="text-center py-8 text-gray-500">
                            <i data-lucide="users" class="w-12 h-12 mx-auto mb-2 text-gray-300"></i>
                            <p>Nenhum fornecedor com preços cadastrados</p>
                        </div>
                    `}
                </div>
            `;
            
            Modal.show(content, {
                title: `Fornecedores`,
                size: 'max-w-2xl'
            });
        } catch (error) {
            Toast.error('Erro ao carregar fornecedores do produto');
        }
    }

    async handleSubmit(event) {
        event.preventDefault();
        
        const form = event.target;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        const submitBtn = form.querySelector('button[type="submit"]');
        Helpers.setButtonLoading(submitBtn, true);
        
        try {
            if (form.id === 'produto-form') {
                if (this.editingId) {
                    await api.updateProduto(this.editingId, data);
                    Toast.success('Produto atualizado com sucesso!');
                } else {
                    await api.createProduto(data);
                    Toast.success('Produto criado com sucesso!');
                }
            } else if (form.id === 'preco-form') {
                // Converter strings para números
                data.preco = parseFloat(data.preco);
                data.quantidade_unidades = parseInt(data.quantidade_unidades);
                data.produto_id = parseInt(data.produto_id);
                data.fornecedor_id = parseInt(data.fornecedor_id);
                
                await api.addPreco(data);
                Toast.success('Preço adicionado com sucesso!');
            }
            
            Modal.hide();
            this.refresh();
            
        } catch (error) {
            Toast.error(error.message || 'Erro ao salvar');
        } finally {
            Helpers.setButtonLoading(submitBtn, false);
        }
    }

    async deleteProduto(id) {
        try {
            await api.deleteProduto(id);
            Toast.success('Produto removido com sucesso!');
            this.refresh();
        } catch (error) {
            Toast.error('Erro ao remover produto');
        }
    }

    async removePreco(produtoId, fornecedorId) {
        Modal.confirm(
            'Tem certeza que deseja remover este preço?',
            async () => {
                try {
                    await api.removePreco(produtoId, fornecedorId);
                    Toast.success('Preço removido com sucesso!');
                    Modal.hide();
                    this.refresh();
                } catch (error) {
                    Toast.error('Erro ao remover preço');
                }
            }
        );
    }

    handleSearch(term) {
        this.searchTerm = term.toLowerCase();
        this.applyFilters();
    }

    handleCategoryFilter(category) {
        this.selectedCategory = category;
        this.applyFilters();
    }

    handleSort(value) {
        const [field, direction] = value.split('-');
        this.sortBy = field;
        this.sortDirection = direction;
        
        this.filteredProdutos = Helpers.sortBy(
            this.filteredProdutos,
            field,
            direction
        );
        
        this.updateTable();
    }

    applyFilters() {
        this.filteredProdutos = this.produtos.filter(produto => {
            const matchesSearch = !this.searchTerm || 
                produto.nome.toLowerCase().includes(this.searchTerm) ||
                (produto.categoria && produto.categoria.toLowerCase().includes(this.searchTerm)) ||
                (produto.descricao && produto.descricao.toLowerCase().includes(this.searchTerm));
            
            const matchesCategory = !this.selectedCategory || 
                produto.categoria === this.selectedCategory;
            
            return matchesSearch && matchesCategory;
        });
        
        // Aplicar ordenação atual
        if (this.sortBy) {
            this.filteredProdutos = Helpers.sortBy(
                this.filteredProdutos,
                this.sortBy,
                this.sortDirection
            );
        }
        
        this.updateTable();
    }

    updateTable() {
        const tbody = document.getElementById('produtos-tbody');
        if (tbody) {
            tbody.innerHTML = this.renderProdutosRows();
            if (window.lucide) {
                lucide.createIcons();
            }
        }
    }

    renderError() {
        return `
            <div class="text-center py-12">
                <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i data-lucide="alert-triangle" class="w-8 h-8 text-red-600"></i>
                </div>
                <h3 class="text-lg font-medium text-gray-900 mb-2">Erro ao carregar produtos</h3>
                <p class="text-gray-600 mb-4">Não foi possível carregar a lista de produtos.</p>
                <button onclick="produtos.refresh()" class="btn-primary">
                    <i data-lucide="refresh-cw" class="w-4 h-4"></i>
                    <span>Tentar novamente</span>
                </button>
            </div>
        `;
    }

    async refresh() {
        try {
            await Promise.all([
                this.loadProdutos(),
                this.loadFornecedores()
            ]);
            this.filteredProdutos = [...this.produtos];
            if (window.app) {
                app.renderCurrentTab();
            }
            Toast.success('Lista atualizada!');
        } catch (error) {
            Toast.error('Erro ao atualizar lista');
        }
    }

    resetForm() {
        this.editingId = null;
    }

    afterRender() {
        // Adicionar event listeners para formulários
        const produtoForm = document.getElementById('produto-form');
        if (produtoForm) {
            produtoForm.addEventListener('submit', (e) => this.handleSubmit(e));
        }

        const precoForm = document.getElementById('preco-form');
        if (precoForm) {
            precoForm.addEventListener('submit', (e) => this.handleSubmit(e));
        }
    }
}

// Instância global
window.produtos = new Produtos();
