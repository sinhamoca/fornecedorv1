// Classe de utilitários
class Helpers {
    // Formatação de moeda
    static formatCurrency(value) {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value || 0);
    }

    // Formatação de data
    static formatDate(dateString) {
        if (!dateString) return 'N/A';
        return new Intl.DateTimeFormat('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }).format(new Date(dateString));
    }

    // Formatação de data relativa
    static formatRelativeDate(dateString) {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Hoje';
        if (diffDays === 1) return 'Ontem';
        if (diffDays < 7) return `${diffDays} dias atrás`;
        if (diffDays < 30) return `${Math.floor(diffDays / 7)} semanas atrás`;
        return `${Math.floor(diffDays / 30)} meses atrás`;
    }

    // Sanitização de strings
    static sanitizeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // Validação de email
    static isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    // Validação de telefone brasileiro
    static isValidPhone(phone) {
        const phoneRegex = /^\(\d{2}\)\s\d{4,5}-\d{4}$/;
        return phoneRegex.test(phone);
    }

    // Formatação de telefone
    static formatPhone(phone) {
        const cleaned = phone.replace(/\D/g, '');
        if (cleaned.length === 11) {
            return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
        } else if (cleaned.length === 10) {
            return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
        }
        return phone;
    }

    // Capitalização de strings
    static capitalize(str) {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
    }

    // Capitalização de nomes próprios
    static capitalizeWords(str) {
        if (!str) return '';
        return str.split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    }

    // Debounce para otimizar pesquisas
    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // Geração de ID único
    static generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // Cópia para clipboard
    static async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (err) {
            // Fallback para navegadores mais antigos
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            return true;
        }
    }

    // Download de dados como JSON
    static downloadJSON(data, filename) {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    // Comparação de objetos
    static deepEqual(obj1, obj2) {
        return JSON.stringify(obj1) === JSON.stringify(obj2);
    }

    // Ordenação de array por propriedade
    static sortBy(array, property, direction = 'asc') {
        return [...array].sort((a, b) => {
            const aVal = a[property];
            const bVal = b[property];
            
            if (direction === 'asc') {
                return aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
            } else {
                return aVal < bVal ? 1 : aVal > bVal ? -1 : 0;
            }
        });
    }

    // Filtro de array por múltiplas propriedades
    static filterBy(array, filters) {
        return array.filter(item => {
            return Object.keys(filters).every(key => {
                const filterValue = filters[key];
                const itemValue = item[key];
                
                if (typeof filterValue === 'string') {
                    return itemValue && itemValue.toLowerCase().includes(filterValue.toLowerCase());
                }
                
                return itemValue === filterValue;
            });
        });
    }

    // Grouping de array por propriedade
    static groupBy(array, property) {
        return array.reduce((groups, item) => {
            const key = item[property];
            if (!groups[key]) {
                groups[key] = [];
            }
            groups[key].push(item);
            return groups;
        }, {});
    }

    // Cálculo de diferença percentual
    static percentageDifference(oldValue, newValue) {
        if (oldValue === 0) return newValue > 0 ? 100 : 0;
        return ((newValue - oldValue) / oldValue) * 100;
    }

    // Truncate de texto
    static truncate(text, length = 50) {
        if (!text || text.length <= length) return text;
        return text.substr(0, length) + '...';
    }

    // Escaping de caracteres especiais para regex
    static escapeRegex(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    // Verificação se é móvel
    static isMobile() {
        return window.innerWidth <= 768;
    }

    // Loading state para botões
    static setButtonLoading(button, loading = true) {
        if (!button) return;
        
        if (loading) {
            button.disabled = true;
            const originalText = button.innerHTML;
            button.dataset.originalText = originalText;
            button.innerHTML = `
                <div class="loading-spinner"></div>
                <span>Carregando...</span>
            `;
        } else {
            button.disabled = false;
            button.innerHTML = button.dataset.originalText || button.innerHTML;
            delete button.dataset.originalText;
        }
    }

    // Animação de contagem
    static animateCounter(element, endValue, duration = 1000) {
        if (!element) return;
        
        const startValue = 0;
        const startTime = performance.now();
        
        const updateCounter = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const currentValue = Math.floor(progress * (endValue - startValue) + startValue);
            element.textContent = currentValue;
            
            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            }
        };
        
        requestAnimationFrame(updateCounter);
    }

    // Formatação de números grandes
    static formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    }

    // Geração de cores aleatórias
    static randomColor() {
        const colors = [
            'rgb(59 130 246)', 'rgb(34 197 94)', 'rgb(245 158 11)',
            'rgb(239 68 68)', 'rgb(147 51 234)', 'rgb(20 184 166)',
            'rgb(245 101 101)', 'rgb(168 85 247)', 'rgb(34 211 238)'
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }
}

// Toast Notifications
class Toast {
    static show(message, type = 'info', duration = 5000) {
        const container = document.getElementById('toastContainer');
        if (!container) return;
        
        const toast = document.createElement('div');
        const id = Helpers.generateId();
        
        toast.id = id;
        toast.className = `toast ${type}`;
        
        const icons = {
            success: 'check-circle',
            error: 'x-circle',
            warning: 'alert-triangle',
            info: 'info'
        };
        
        toast.innerHTML = `
            <i data-lucide="${icons[type]}" class="w-5 h-5"></i>
            <span>${message}</span>
            <button onclick="Toast.hide('${id}')" class="ml-2 hover:opacity-75">
                <i data-lucide="x" class="w-4 h-4"></i>
            </button>
        `;
        
        container.appendChild(toast);
        
        // Inicializar ícones do Lucide
        if (window.lucide) {
            lucide.createIcons();
        }
        
        if (duration > 0) {
            setTimeout(() => Toast.hide(id), duration);
        }
        
        return id;
    }
    
    static hide(id) {
        const toast = document.getElementById(id);
        if (toast) {
            toast.style.animation = 'slideUp 0.3s ease-out reverse';
            setTimeout(() => toast.remove(), 300);
        }
    }
    
    static success(message, duration) {
        return this.show(message, 'success', duration);
    }
    
    static error(message, duration) {
        return this.show(message, 'error', duration);
    }
    
    static warning(message, duration) {
        return this.show(message, 'warning', duration);
    }
    
    static info(message, duration) {
        return this.show(message, 'info', duration);
    }
}

// Modal Manager
class Modal {
    static currentModalId = null;

    static show(content, options = {}) {
        const { title = 'Modal', size = 'max-w-2xl', onClose = null } = options;
        
        // Fechar modal anterior se existir
        if (this.currentModalId) {
            this.hide(this.currentModalId);
        }
        
        const modalId = Helpers.generateId();
        this.currentModalId = modalId;
        
        const overlay = document.createElement('div');
        overlay.id = modalId;
        overlay.className = 'modal-overlay';
        overlay.innerHTML = `
            <div class="modal-content ${size}">
                <div class="flex items-center justify-between p-6 border-b border-gray-200">
                    <h2 class="text-xl font-semibold text-gray-900">${title}</h2>
                    <button class="modal-close p-2 hover:bg-gray-100 rounded-lg transition-colors">
                        <i data-lucide="x" class="w-5 h-5"></i>
                    </button>
                </div>
                <div class="modal-body">
                    ${content}
                </div>
            </div>
        `;
        
        const container = document.getElementById('modalContainer');
        if (container) {
            container.appendChild(overlay);
            
            // Inicializar ícones do Lucide
            if (window.lucide) {
                lucide.createIcons();
            }
            
            // Event listeners
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    Modal.hide(modalId, onClose);
                }
            });
            
            overlay.querySelector('.modal-close').addEventListener('click', () => {
                Modal.hide(modalId, onClose);
            });
            
            // ESC key
            const escHandler = (e) => {
                if (e.key === 'Escape') {
                    Modal.hide(modalId, onClose);
                    document.removeEventListener('keydown', escHandler);
                }
            };
            document.addEventListener('keydown', escHandler);
        }
        
        return modalId;
    }
    
    static hide(modalId = null, onClose = null) {
        // Se não especificar ID, fechar o modal atual
        const targetModalId = modalId || this.currentModalId;
        
        if (!targetModalId) return;
        
        const modal = document.getElementById(targetModalId);
        if (modal) {
            modal.style.animation = 'fadeIn 0.3s ease-out reverse';
            setTimeout(() => {
                modal.remove();
                if (onClose) onClose();
                
                // Limpar referência do modal atual
                if (targetModalId === this.currentModalId) {
                    this.currentModalId = null;
                }
            }, 300);
        }
    }
    
    // Método para fechar modal atual sem ID
    static hideCurrentModal() {
        this.hide();
    }
    
    static confirm(message, onConfirm, onCancel = null) {
        const content = `
            <div class="p-6">
                <div class="flex items-center space-x-3 mb-4">
                    <div class="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                        <i data-lucide="alert-triangle" class="w-6 h-6 text-yellow-600"></i>
                    </div>
                    <div>
                        <h3 class="text-lg font-medium text-gray-900">Confirmação</h3>
                        <p class="text-gray-600">${message}</p>
                    </div>
                </div>
                <div class="flex justify-end space-x-3">
                    <button class="btn-secondary cancel-btn">Cancelar</button>
                    <button class="btn-danger confirm-btn">Confirmar</button>
                </div>
            </div>
        `;
        
        const modalId = this.show(content, { title: 'Confirmação' });
        
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.querySelector('.confirm-btn').addEventListener('click', () => {
                this.hide(modalId);
                if (onConfirm) onConfirm();
            });
            
            modal.querySelector('.cancel-btn').addEventListener('click', () => {
                this.hide(modalId);
                if (onCancel) onCancel();
            });
        }
        
        return modalId;
    }
}

// Instâncias globais
window.Helpers = Helpers;
window.Toast = Toast;
window.Modal = Modal;
