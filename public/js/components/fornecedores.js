class Fornecedores {
    constructor() {
        this.fornecedores = [];
        this.filteredFornecedores = [];
        this.searchTerm = '';
        this.sortBy = 'nome';
        this.sortDirection = 'asc';
        this.editingId = null;
    }

    async render() {
        try {
            await this.loadFornecedores();
            this.filteredFornecedores = [...this.fornecedores];
            
            return `
                <div class="space-y-6 animate-fade-in">
                    <!-- Header -->
                    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <h2 class="text-2xl font-bold text-gray-900">Fornecedores</h2>
                            <p class="text-gray-600">Gerencie seus fornecedores e suas informações</p>
                        </div>
                        <button onclick="fornecedores.showCreateModal()" class="btn-primary">
                            <i data-lucide="plus" class="w-5 h-5"></i>
                            <span>Novo Fornecedor</span>
                        </button>
                    </div>

                    <!-- Filters -->
                    <div class="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
                        <div class="flex flex-col sm:flex-row gap-4">
                            <div class="flex-1">
                                <div class="relative">
                                    <i data-lucide="search" class="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                                    <input
                                        type="text"
                                        placeholder="Buscar fornecedores..."
                                        class="form-input pl-10"
                                        onkeyup="fornecedores.handleSearch(this.value)"
                                    />
                                </div>
                            </div>
                            <div class="flex gap-2">
                                <select class="form-select" onchange="fornecedores.handleSort(this.value)">
                                    <option value="nome-asc">Nome (A-Z)</option>
                                    <option value="nome-desc">Nome (Z-A)</option>
                                    <option value="rating-desc">Melhor Avaliação</option>
                                    <option value="rating-asc">Pior Avaliação</option>
                                </select>
                            </div>
                        </div>
                        
                        <!-- Quick Stats -->
                        <div class="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
                            <span>Total: <strong>${this.fornecedores.length}</strong></span>
                            <span>Com entrega: <strong>${this.fornecedores.filter(f => f.faz_entrega).length}</strong></span>
                            <span>Média de avaliação: <strong>${this.getAverageRating()}</strong></span>
                        </div>
                    </div>

                    <!-- Fornecedores Grid -->
                    <div id="fornecedores-container">
                        ${this.renderFornecedores()}
                    </div>
                </div>
            `;
        } catch (error) {
            return this.renderError();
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

    renderFornecedores() {
        if (this.filteredFornecedores.length === 0) {
            return this.renderEmpty();
        }

        return `
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                ${this.filteredFornecedores.map((fornecedor, index) => `
                    <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6 card-hover animate-slide-up" style="animation-delay: ${index * 0.1}s">
                        <!-- Header -->
                        <div class="flex items-start justify-between mb-4">
                            <div class="flex items-center space-x-3">
                                <div class="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center text-white font-bold text-lg">
                                    ${fornecedor.nome.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h3 class="font-semibold text-gray-900">${fornecedor.nome}</h3>
                                    <p class="text-sm text-gray-500">${fornecedor.telefone || 'Sem telefone'}</p>
                                </div>
                            </div>
                            <div class="flex space-x-1">
                                <button onclick="fornecedores.showEditModal(${fornecedor.id})" class="p-2 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors" title="Editar">
                                    <i data-lucide="edit-3" class="w-4 h-4"></i>
                                </button>
                                <button onclick="fornecedores.showDeleteModal(${fornecedor.id}, '${fornecedor.nome.replace(/'/g, "\\'")}')" class="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors" title="Excluir">
                                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                                </button>
                            </div>
                        </div>
                        
                        <!-- Info Cards -->
                        <div class="space-y-3">
                            <!-- Entrega -->
                            <div class="flex items-center justify-between">
                                <span class="text-sm text-gray-600">Faz entrega?</span>
                                <div class="status-tag ${fornecedor.faz_entrega ? 'success' : 'error'}">
                                    <i data-lucide="${fornecedor.faz_entrega ? 'truck' : 'map-pin'}" class="w-4 h-4"></i>
                                    <span>${fornecedor.faz_entrega ? 'Sim' : 'Retirada'}</span>
                                </div>
                            </div>
                            
                            <!-- Rating -->
                            <div class="flex items-center justify-between">
                                <span class="text-sm text-gray-600">Avaliação</span>
                                <div class="flex items-center space-x-1">
                                    ${this.renderStars(fornecedor.rating)}
                                    <span class="text-sm font-medium ml-2">${fornecedor.rating || 0}</span>
                                </div>
                            </div>
                            
                            <!-- Email -->
                            ${fornecedor.email ? `
                                <div class="flex items-center justify-between">
                                    <span class="text-sm text-gray-600">Email</span>
                                    <a href="mailto:${fornecedor.email}" class="text-sm text-blue-600 hover:text-blue-700 truncate max-w-32" title="${fornecedor.email}">
                                        ${Helpers.truncate(fornecedor.email, 20)}
                                    </a>
                                </div>
                            ` : ''}
                        </div>
                        
                        <!-- Actions -->
                        <div class="mt-6 flex space-x-2">
                            <button onclick="fornecedores.viewProdutos(${fornecedor.id})" class="flex-1 btn-secondary text-sm py-2">
                                <i data-lucide="package" class="w-4 h-4"></i>
                                <span>Produtos</span>
                            </button>
                            <button onclick="fornecedores.contact(${fornecedor.id})" class="flex-1 btn-secondary text-sm py-2">
                                <i data-lucide="phone" class="w-4 h-4"></i>
                                <span>Contato</span>
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    renderStars(rating) {
        const stars = [];
        const fullStars = Math.floor(rating || 0);
        const hasHalfStar = (rating || 0) % 1 !== 0;
        
        for (let i = 0; i < 5; i++) {
            if (i < fullStars) {
                stars.push('<i data-lucide="star" class="w-4 h-4 text-yellow-400 fill-current"></i>');
            } else if (i === fullStars && hasHalfStar) {
                stars.push('<i data-lucide="star-half" class="w-4 h-4 text-yellow-400 fill-current"></i>');
            } else {
                stars.push('<i data-lucide="star" class="w-4 h-4 text-gray-300"></i>');
            }
        }
        
        return stars.join('');
    }

    renderEmpty() {
        return `
            <div class="text-center py-12">
                <div class="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i data-lucide="users" class="w-12 h-12 text-gray-400"></i>
                </div>
                <h3 class="text-lg font-medium text-gray-900 mb-2">
                    ${this.searchTerm ? 'Nenhum fornecedor encontrado' : 'Nenhum fornecedor cadastrado'}
                </h3>
                <p class="text-gray-600 mb-6">
                    ${this.searchTerm ? 
                        `Não encontramos fornecedores com o termo "${this.searchTerm}"` : 
                        'Comece adicionando seu primeiro fornecedor'
                    }
                </p>
                ${!this.searchTerm ? `
                    <button onclick="fornecedores.showCreateModal()" class="btn-primary">
                        <i data-lucide="plus" class="w-5 h-5"></i>
                        <span>Adicionar Fornecedor</span>
                    </button>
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
                <h3 class="text-lg font-medium text-gray-900 mb-2">Erro ao carregar fornecedores</h3>
                <p class="text-gray-600 mb-4">Não foi possível carregar a lista de fornecedores.</p>
                <button onclick="fornecedores.refresh()" class="btn-primary">
                    <i data-lucide="refresh-cw" class="w-4 h-4"></i>
                    <span>Tentar novamente</span>
                </button>
            </div>
        `;
    }

    showCreateModal() {
        this.editingId = null;
        const content = this.renderFornecedorForm();
        Modal.show(content, {
            title: 'Novo Fornecedor',
            onClose: () => this.resetForm()
        });
    }

    async showEditModal(id) {
        try {
            const fornecedor = await api.getFornecedor(id);
            this.editingId = id;
            const content = this.renderFornecedorForm(fornecedor);
            Modal.show(content, {
                title: 'Editar Fornecedor',
                onClose: () => this.resetForm()
            });
        } catch (error) {
            Toast.error('Erro ao carregar dados do fornecedor');
        }
    }

    renderFornecedorForm(fornecedor = null) {
        return `
            <form id="fornecedor-form" class="p-6 space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Nome *</label>
                        <input
                            type="text"
                            name="nome"
                            value="${fornecedor?.nome || ''}"
                            class="form-input"
                            placeholder="Nome do fornecedor"
                            required
                        />
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Telefone</label>
                        <input
                            type="text"
                            name="telefone"
                            value="${fornecedor?.telefone || ''}"
                            class="form-input"
                            placeholder="(11) 99999-9999"
                            onkeyup="this.value = Helpers.formatPhone(this.value)"
                        />
                    </div>
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <input
                        type="email"
                        name="email"
                        value="${fornecedor?.email || ''}"
                        class="form-input"
                        placeholder="contato@fornecedor.com"
                    />
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Endereço</label>
                    <textarea
                        name="endereco"
                        class="form-input"
                        rows="2"
                        placeholder="Endereço completo do fornecedor"
                    >${fornecedor?.endereco || ''}</textarea>
                </div>
                
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label class="flex items-center space-x-2">
                            <input
                                type="checkbox"
                                name="faz_entrega"
                                ${fornecedor?.faz_entrega ? 'checked' : ''}
                                class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span class="text-sm font-medium text-gray-700">Faz entrega</span>
                        </label>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Avaliação</label>
                        <select name="rating" class="form-select">
                            <option value="0" ${(fornecedor?.rating || 0) == 0 ? 'selected' : ''}>Sem avaliação</option>
                            <option value="1" ${fornecedor?.rating == 1 ? 'selected' : ''}>⭐ 1 estrela</option>
                            <option value="2" ${fornecedor?.rating == 2 ? 'selected' : ''}>⭐⭐ 2 estrelas</option>
                            <option value="3" ${fornecedor?.rating == 3 ? 'selected' : ''}>⭐⭐⭐ 3 estrelas</option>
                            <option value="4" ${fornecedor?.rating == 4 ? 'selected' : ''}>⭐⭐⭐⭐ 4 estrelas</option>
                            <option value="5" ${fornecedor?.rating == 5 ? 'selected' : ''}>⭐⭐⭐⭐⭐ 5 estrelas</option>
                        </select>
                    </div>
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">Observações</label>
                    <textarea
                        name="observacoes"
                        class="form-input"
                        rows="3"
                        placeholder="Observações sobre o fornecedor..."
                    >${fornecedor?.observacoes || ''}</textarea>
                </div>
                
                <div class="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                    <button type="button" onclick="Modal.hideCurrentModal()" class="btn-secondary">
                        Cancelar
                    </button>
                    <button type="submit" class="btn-primary">
                        <i data-lucide="save" class="w-4 h-4"></i>
                        <span>${fornecedor ? 'Atualizar' : 'Salvar'}</span>
                    </button>
                </div>
            </form>
        `;
    }

    showDeleteModal(id, nome) {
        Modal.confirm(
            `Tem certeza que deseja remover o fornecedor "${nome}"? Esta ação não pode ser desfeita.`,
            () => this.deleteFornecedor(id)
        );
    }

    async handleSubmit(event) {
        event.preventDefault();
        
        const form = event.target;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        // Converter checkbox
        data.faz_entrega = data.faz_entrega === 'on';
        data.rating = parseFloat(data.rating) || 0;
        
        const submitBtn = form.querySelector('button[type="submit"]');
        Helpers.setButtonLoading(submitBtn, true);
        
        try {
            if (this.editingId) {
                await api.updateFornecedor(this.editingId, data);
                Toast.success('Fornecedor atualizado com sucesso!');
            } else {
                await api.createFornecedor(data);
                Toast.success('Fornecedor criado com sucesso!');
            }
            
            // Fechar modal e atualizar lista
            Modal.hideCurrentModal();
            this.refresh();
            
        } catch (error) {
            Toast.error(error.message || 'Erro ao salvar fornecedor');
        } finally {
            Helpers.setButtonLoading(submitBtn, false);
        }
    }

    async deleteFornecedor(id) {
        try {
            await api.deleteFornecedor(id);
            Toast.success('Fornecedor removido com sucesso!');
            this.refresh();
        } catch (error) {
            Toast.error('Erro ao remover fornecedor');
        }
    }

    handleSearch(term) {
        this.searchTerm = term.toLowerCase();
        this.filteredFornecedores = this.fornecedores.filter(fornecedor =>
            fornecedor.nome.toLowerCase().includes(this.searchTerm) ||
            (fornecedor.email && fornecedor.email.toLowerCase().includes(this.searchTerm)) ||
            (fornecedor.telefone && fornecedor.telefone.includes(this.searchTerm))
        );
        this.updateFornecedoresContainer();
    }

    handleSort(value) {
        const [field, direction] = value.split('-');
        this.sortBy = field;
        this.sortDirection = direction;
        
        this.filteredFornecedores = Helpers.sortBy(
            this.filteredFornecedores,
            field,
            direction
        );
        
        this.updateFornecedoresContainer();
    }

    updateFornecedoresContainer() {
        const container = document.getElementById('fornecedores-container');
        if (container) {
            container.innerHTML = this.renderFornecedores();
            if (window.lucide) {
                lucide.createIcons();
            }
        }
    }

    async viewProdutos(id) {
        try {
            const produtos = await api.getFornecedorProdutos(id);
            const fornecedor = this.fornecedores.find(f => f.id === id);
            
            const content = `
                <div class="p-6">
                    <div class="mb-4">
                        <h3 class="text-lg font-semibold">Produtos de ${fornecedor.nome}</h3>
                        <p class="text-gray-600">${produtos.length} produtos cadastrados</p>
                    </div>
                    
                    ${produtos.length > 0 ? `
                        <div class="space-y-3 max-h-96 overflow-y-auto">
                            ${produtos.map(produto => `
                                <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                    <div>
                                        <h4 class="font-medium">${produto.nome}</h4>
                                        <p class="text-sm text-gray-600">${produto.categoria}</p>
                                    </div>
                                    <div class="text-right">
                                        <p class="font-semibold text-green-600">${Helpers.formatCurrency(produto.preco_unitario)}/un</p>
                                        <p class="text-sm text-gray-500">${produto.unidade_venda} - ${Helpers.formatCurrency(produto.preco)}</p>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    ` : `
                        <div class="text-center py-8 text-gray-500">
                            <i data-lucide="package" class="w-12 h-12 mx-auto mb-2 text-gray-300"></i>
                            <p>Nenhum produto cadastrado para este fornecedor</p>
                        </div>
                    `}
                </div>
            `;
            
            Modal.show(content, {
                title: `Produtos - ${fornecedor.nome}`,
                size: 'max-w-4xl'
            });
        } catch (error) {
            Toast.error('Erro ao carregar produtos do fornecedor');
        }
    }

    contact(id) {
        const fornecedor = this.fornecedores.find(f => f.id === id);
        
        const content = `
            <div class="p-6">
                <div class="flex items-center space-x-4 mb-6">
                    <div class="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center text-white font-bold text-2xl">
                        ${fornecedor.nome.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h3 class="text-xl font-semibold">${fornecedor.nome}</h3>
                        <p class="text-gray-600">Informações de contato</p>
                    </div>
                </div>
                
                <div class="space-y-4">
                    ${fornecedor.telefone ? `
                        <div class="flex items-center space-x-3">
                            <i data-lucide="phone" class="w-5 h-5 text-gray-400"></i>
                            <span>${fornecedor.telefone}</span>
                            <button onclick="window.open('tel:${fornecedor.telefone}')" class="text-blue-600 hover:text-blue-700">
                                <i data-lucide="external-link" class="w-4 h-4"></i>
                            </button>
                        </div>
                    ` : ''}
                    
                    ${fornecedor.email ? `
                        <div class="flex items-center space-x-3">
                            <i data-lucide="mail" class="w-5 h-5 text-gray-400"></i>
                            <span>${fornecedor.email}</span>
                            <button onclick="window.open('mailto:${fornecedor.email}')" class="text-blue-600 hover:text-blue-700">
                                <i data-lucide="external-link" class="w-4 h-4"></i>
                            </button>
                        </div>
                    ` : ''}
                    
                    ${fornecedor.endereco ? `
                        <div class="flex items-start space-x-3">
                            <i data-lucide="map-pin" class="w-5 h-5 text-gray-400 mt-0.5"></i>
                            <span>${fornecedor.endereco}</span>
                        </div>
                    ` : ''}
                    
                    <div class="flex items-center space-x-3">
                        <i data-lucide="${fornecedor.faz_entrega ? 'truck' : 'map-pin'}" class="w-5 h-5 text-gray-400"></i>
                        <span>${fornecedor.faz_entrega ? 'Faz entrega' : 'Apenas retirada'}</span>
                    </div>
                    
                    ${fornecedor.observacoes ? `
                        <div class="flex items-start space-x-3">
                            <i data-lucide="file-text" class="w-5 h-5 text-gray-400 mt-0.5"></i>
                            <span>${fornecedor.observacoes}</span>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
        
        Modal.show(content, {
            title: 'Contato',
            size: 'max-w-lg'
        });
    }

    getAverageRating() {
        if (this.fornecedores.length === 0) return '0.0';
        
        const total = this.fornecedores.reduce((sum, f) => sum + (f.rating || 0), 0);
        return (total / this.fornecedores.length).toFixed(1);
    }

    async refresh() {
        try {
            await this.loadFornecedores();
            this.filteredFornecedores = [...this.fornecedores];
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
        // Event listeners são configurados automaticamente via event delegation no app.js
    }
}

// Instância global
window.fornecedores = new Fornecedores();
