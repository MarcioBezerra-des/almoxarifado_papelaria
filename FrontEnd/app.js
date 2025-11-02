// Navigation Management
class NavigationManager {
    constructor() {
        this.initializeNavigation();
    }

    initializeNavigation() {
        this.setupSidebarToggle();
        this.setupMenuNavigation();
        this.setupMobileNavigation();
    }

    setupSidebarToggle() {
        const sidebarToggle = document.getElementById('sidebar-toggle');
        const sidebar = document.querySelector('.sidebar');
        
        if (sidebarToggle && sidebar) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('collapsed');
                localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));
            });

            // Restore sidebar state
            const isCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
            if (isCollapsed) {
                sidebar.classList.add('collapsed');
            }
        }
    }

    setupMenuNavigation() {
        const menuItems = document.querySelectorAll('.menu-item');
        const sections = document.querySelectorAll('.content-section');
        const pageTitle = document.getElementById('page-title');
        const headerActions = document.querySelector('.header-actions');

        menuItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                
                const targetSection = item.dataset.section;
                
                // Update active menu item
                menuItems.forEach(mi => mi.classList.remove('active'));
                item.classList.add('active');
                
                // Show target section
                sections.forEach(section => {
                    section.classList.remove('active');
                });
                
                const targetElement = document.getElementById(`${targetSection}-section`);
                if (targetElement) {
                    targetElement.classList.add('active');
                }

                // Update page title and header actions
                this.updateHeader(targetSection, pageTitle, headerActions);
                
                // Store current section
                localStorage.setItem('currentSection', targetSection);
            });
        });

        // Restore current section
        const currentSection = localStorage.getItem('currentSection') || 'dashboard';
        const targetMenuItem = document.querySelector(`[data-section="${currentSection}"]`);
        if (targetMenuItem) {
            targetMenuItem.click();
        }
    }

    updateHeader(section, pageTitle, headerActions) {
        const titles = {
            dashboard: 'Dashboard',
            materials: 'Materiais',
            sales: 'Vendas',
            reports: 'Relatórios'
        };

        pageTitle.textContent = titles[section] || 'Dashboard';

        // Show/hide add material button based on section
        const addMaterialBtn = document.getElementById('add-material-btn');
        if (addMaterialBtn) {
            addMaterialBtn.style.display = (section === 'materials' || section === 'dashboard') ? 'flex' : 'none';
        }
    }

    setupMobileNavigation() {
        const sidebar = document.querySelector('.sidebar');
        const mainContent = document.querySelector('.main-content');
        
        // Close sidebar when clicking outside on mobile
        if (window.innerWidth <= 768) {
            mainContent?.addEventListener('click', () => {
                sidebar?.classList.remove('active');
            });
        }

        // Handle window resize
        window.addEventListener('resize', () => {
            if (window.innerWidth > 768) {
                sidebar?.classList.remove('active');
            }
        });
    }
}

// Toast Notification System
class ToastManager {
    constructor() {
        this.container = document.getElementById('toast-container') || this.createContainer();
    }

    createContainer() {
        const container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
        return container;
    }

    show(message, type = 'info', duration = 3000) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = this.getIcon(type);
        toast.innerHTML = `
            <i class="${icon}"></i>
            <span>${message}</span>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;

        this.container.appendChild(toast);

        // Auto remove
        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, duration);

        return toast;
    }

    getIcon(type) {
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };
        return icons[type] || icons.info;
    }

    success(message, duration) {
        return this.show(message, 'success', duration);
    }

    error(message, duration) {
        return this.show(message, 'error', duration);
    }

    warning(message, duration) {
        return this.show(message, 'warning', duration);
    }

    info(message, duration) {
        return this.show(message, 'info', duration);
    }
}

class MaterialManager {
    constructor() {
        this.apiUrl = '../BackEnd/api.php';
        this.vendasApiUrl = '../BackEnd/vendas_api.php';
        this.currentEditId = null;
        this.materials = [];
        this.movimentacoes = [];
        this.toast = new ToastManager();
        
        this.initializeElements();
        this.attachEventListeners();
        this.loadMaterials();
        this.loadDashboard();
    }

    initializeElements() {
        // Modal e formulário
        this.materialModal = document.getElementById('material-modal');
        this.form = document.getElementById('material-form');
        this.formTitle = document.getElementById('form-title');
        this.submitBtn = document.getElementById('submit-btn');
        this.cancelBtn = document.getElementById('cancel-btn');
        this.closeModalBtn = document.getElementById('close-modal');
        
        // Lista de materiais
        this.materialsList = document.getElementById('materials-list');
        this.dashboardMaterialsList = document.getElementById('dashboard-materials-list');
        this.searchInput = document.getElementById('search');
        this.noMaterialsDiv = document.getElementById('no-materials');
        
        // Botões de adicionar material
        this.addMaterialBtn = document.getElementById('add-material-btn');
        this.addMaterialBtn2 = document.getElementById('add-material-btn-2');
        this.addFirstMaterialBtn = document.getElementById('add-first-material');
        
        // Modal de confirmação
        this.confirmModal = document.getElementById('confirm-modal');
        this.confirmMessage = document.getElementById('confirm-message');
        this.confirmActionBtn = document.getElementById('confirm-action');
        this.cancelConfirmBtn = document.getElementById('cancel-confirm');
        
        // Loading
        this.loadingOverlay = document.getElementById('loading-overlay');
        
        // Elementos do dashboard (métricas)
        this.totalMaterials = document.getElementById('total-materials');
        this.totalVendasCount = document.getElementById('total-vendas-count');
        this.receitaTotal = document.getElementById('receita-total');
        this.lucroTotalEl = document.getElementById('lucro-total');
        
        // Elementos de vendas
        this.salesForm = document.getElementById('sales-form');
        this.materialSelect = document.getElementById('material-select');
        this.quantidadeVenda = document.getElementById('quantidade-venda');
        this.valorVenda = document.getElementById('valor-venda');
        this.estoqueDisponivel = document.getElementById('estoque-disponivel');
        this.valorCompraInfo = document.getElementById('valor-compra-info');
        this.saleSummary = document.getElementById('sale-summary');
        this.totalVenda = document.getElementById('total-venda');
        this.lucroEstimado = document.getElementById('lucro-estimado');
        this.margemLucro = document.getElementById('margem-lucro');
        
        // Timeline e histórico
        this.salesTimeline = document.getElementById('sales-timeline');
        this.salesHistoryList = document.getElementById('sales-history-list');
        this.topProductsList = document.getElementById('top-products-list');
        this.salesCountToday = document.getElementById('sales-count-today');
        this.totalSalesBadge = document.getElementById('total-sales-badge');
    }

    attachEventListeners() {
        // Form events
        if (this.form) {
            this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        }
        
        if (this.searchInput) {
            this.searchInput.addEventListener('input', (e) => this.handleSearch(e));
        }

        // Material modal events
        if (this.addMaterialBtn) {
            this.addMaterialBtn.addEventListener('click', () => this.openMaterialModal());
        }
        
        if (this.addMaterialBtn2) {
            this.addMaterialBtn2.addEventListener('click', () => this.openMaterialModal());
        }
        
        if (this.addFirstMaterialBtn) {
            this.addFirstMaterialBtn.addEventListener('click', () => this.openMaterialModal());
        }

        if (this.closeModalBtn) {
            this.closeModalBtn.addEventListener('click', () => this.closeMaterialModal());
        }

        if (this.cancelBtn) {
            this.cancelBtn.addEventListener('click', () => this.closeMaterialModal());
        }

        // Sales events
        if (this.salesForm) {
            this.salesForm.addEventListener('submit', (e) => this.handleSaleSubmit(e));
        }
        
        if (this.materialSelect) {
            this.materialSelect.addEventListener('change', () => this.updateSaleInfo());
        }
        
        if (this.quantidadeVenda) {
            this.quantidadeVenda.addEventListener('input', () => this.calculateSaleTotal());
        }
        
        if (this.valorVenda) {
            this.valorVenda.addEventListener('input', () => this.calculateSaleTotal());
        }

        // Confirmation modal events
        if (this.cancelConfirmBtn) {
            this.cancelConfirmBtn.addEventListener('click', () => this.closeConfirmModal());
        }

        // Close modals when clicking outside
        if (this.materialModal) {
            this.materialModal.addEventListener('click', (e) => {
                if (e.target === this.materialModal) this.closeMaterialModal();
            });
        }

        if (this.confirmModal) {
            this.confirmModal.addEventListener('click', (e) => {
                if (e.target === this.confirmModal) this.closeConfirmModal();
            });
        }

        // Keyboard events
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
    }

    showLoading() {
        if (this.loadingOverlay) {
            this.loadingOverlay.classList.add('active');
        }
    }

    hideLoading() {
        if (this.loadingOverlay) {
            this.loadingOverlay.classList.remove('active');
        }
    }

    // Material Modal Management
    openMaterialModal(material = null) {
        if (material) {
            this.currentEditId = material.id;
            this.formTitle.textContent = 'Editar Material';
            document.getElementById('nome').value = material.nome;
            document.getElementById('quantidade').value = material.quantidade;
            document.getElementById('valor').value = material.valor;
            this.submitBtn.innerHTML = '<i class="fas fa-save"></i> Atualizar';
        } else {
            this.currentEditId = null;
            this.formTitle.textContent = 'Adicionar Material';
            this.resetForm();
            this.submitBtn.innerHTML = '<i class="fas fa-save"></i> Salvar';
        }
        
        if (this.materialModal) {
            this.materialModal.classList.add('active');
            // Focus first input
            const firstInput = this.materialModal.querySelector('input');
            if (firstInput) firstInput.focus();
        }
    }

    closeMaterialModal() {
        if (this.materialModal) {
            this.materialModal.classList.remove('active');
            this.resetForm();
        }
    }

    // Confirmation Modal Management
    openConfirmModal(message, onConfirm) {
        if (this.confirmMessage) {
            this.confirmMessage.textContent = message;
        }
        
        if (this.confirmModal) {
            this.confirmModal.classList.add('active');
        }

        // Remove previous event listeners
        const newConfirmBtn = this.confirmActionBtn.cloneNode(true);
        this.confirmActionBtn.parentNode.replaceChild(newConfirmBtn, this.confirmActionBtn);
        this.confirmActionBtn = newConfirmBtn;

        // Add new event listener
        this.confirmActionBtn.addEventListener('click', () => {
            onConfirm();
            this.closeConfirmModal();
        });
    }

    closeConfirmModal() {
        if (this.confirmModal) {
            this.confirmModal.classList.remove('active');
        }
    }

    async loadMaterials() {
        try {
            this.showLoading();
            const response = await fetch(this.apiUrl);
            
            if (!response.ok) {
                throw new Error('Erro ao carregar materiais');
            }
            
            this.materials = await response.json();
            this.renderMaterials();
            this.updateSummary();
            this.populateMaterialSelect();
            
        } catch (error) {
            console.error('Erro:', error);
            this.showToast('Erro ao carregar materiais', 'error');
        } finally {
            this.hideLoading();
        }
    }

    renderMaterials(materialsToRender = null) {
        const materials = materialsToRender || this.materials;
        
        if (materials.length === 0) {
            this.materialsList.innerHTML = '';
            this.noMaterialsDiv.style.display = 'block';
            document.querySelector('.table-container').style.display = 'none';
            return;
        }

        this.noMaterialsDiv.style.display = 'none';
        document.querySelector('.table-container').style.display = 'block';

        this.materialsList.innerHTML = materials.map(material => {
            const valorCompra = parseFloat(material.valor_compra || material.valor);
            const valorTotal = (valorCompra * parseInt(material.quantidade)).toFixed(2);
            
            return `
                <tr>
                    <td>${this.escapeHtml(material.nome)}</td>
                    <td>${material.quantidade}</td>
                    <td>R$ ${valorCompra.toFixed(2).replace('.', ',')}</td>
                    <td>R$ ${valorTotal.replace('.', ',')}</td>
                    <td>
                        <button class="btn-small btn-history" 
                                onclick="materialManager.showMovimentacoes(${material.id})" 
                                title="Ver movimentações">
                            <i class="fas fa-history"></i> Histórico
                        </button>
                    </td>
                    <td>
                        <div class="actions">
                            <button class="btn-small btn-sell" 
                                    onclick="materialManager.quickSale(${material.id})" 
                                    title="Venda rápida"
                                    ${material.quantidade === 0 ? 'disabled' : ''}>
                                <i class="fas fa-shopping-cart"></i> Vender
                            </button>
                            <button class="btn-small btn-edit" 
                                    onclick="materialManager.editMaterial(${material.id})" 
                                    title="Editar material">
                                <i class="fas fa-edit"></i> Editar
                            </button>
                            <button class="btn-small btn-delete" 
                                    onclick="materialManager.deleteMaterial(${material.id})" 
                                    title="Excluir material">
                                <i class="fas fa-trash"></i> Excluir
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    updateSummary() {
        const totalMaterials = this.materials.length;
        const totalItems = this.materials.reduce((sum, material) => sum + parseInt(material.quantidade), 0);
        const totalValue = this.materials.reduce((sum, material) => {
            return sum + (parseFloat(material.valor) * parseInt(material.quantidade));
        }, 0);

        this.totalMaterials.textContent = totalMaterials;
        this.totalItems.textContent = totalItems.toLocaleString('pt-BR');
        this.totalValue.textContent = `R$ ${totalValue.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
    }

    handleSearch(e) {
        const searchTerm = e.target.value.toLowerCase();
        
        if (searchTerm === '') {
            this.renderMaterials();
            return;
        }

        const filteredMaterials = this.materials.filter(material =>
            material.nome.toLowerCase().includes(searchTerm)
        );
        
        this.renderMaterials(filteredMaterials);
    }

    async handleSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(this.form);
        const material = {
            nome: formData.get('nome').trim(),
            quantidade: parseInt(formData.get('quantidade')),
            valor: parseFloat(formData.get('valor'))
        };

        if (!material.nome || material.quantidade < 0 || material.valor < 0) {
            this.showToast('Por favor, preencha todos os campos corretamente', 'error');
            return;
        }

        try {
            this.showLoading();
            
            const url = this.currentEditId ? `${this.apiUrl}/${this.currentEditId}` : this.apiUrl;
            const method = this.currentEditId ? 'PUT' : 'POST';
            
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(material)
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Erro ao salvar material');
            }

            const message = this.currentEditId ? 'Material atualizado com sucesso!' : 'Material adicionado com sucesso!';
            this.showToast(message);
            
            this.resetForm();
            this.loadMaterials();

        } catch (error) {
            console.error('Erro:', error);
            this.showToast(error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    async editMaterial(id) {
        try {
            // Desabilitar botões para evitar cliques múltiplos
            this.disableActionButtons(true);
            this.showLoading();
            
            const response = await fetch(`${this.apiUrl}/${id}`);
            
            if (!response.ok) {
                throw new Error('Material não encontrado');
            }
            
            const material = await response.json();
            
            // Preencher o formulário
            document.getElementById('nome').value = material.nome;
            document.getElementById('quantidade').value = material.quantidade;
            document.getElementById('valor').value = parseFloat(material.valor);
            
            // Atualizar interface
            this.currentEditId = id;
            this.formTitle.textContent = `Editar Material - ${material.nome}`;
            this.submitBtn.innerHTML = '<i class="fas fa-save"></i> Atualizar';
            this.cancelBtn.style.display = 'inline-flex';
            
            // Adicionar classe visual para indicar modo de edição
            document.querySelector('.form-section').classList.add('editing');
            
            // Scroll para o formulário
            document.querySelector('.form-section').scrollIntoView({ 
                behavior: 'smooth',
                block: 'start'
            });
            
            // Focar no primeiro campo
            setTimeout(() => {
                document.getElementById('nome').focus();
            }, 500);
            
            this.showToast(`Modo de edição: ${material.nome}`, 'success');

        } catch (error) {
            console.error('Erro:', error);
            this.showToast('Erro ao carregar material para edição', 'error');
        } finally {
            this.hideLoading();
            this.disableActionButtons(false);
        }
    }

    deleteMaterial(id) {
        // Encontrar o material para mostrar informações no modal
        const material = this.materials.find(m => m.id == id);
        if (!material) {
            this.showToast('Material não encontrado', 'error');
            return;
        }
        
        this.materialToDelete = id;
        
        // Atualizar texto do modal com informações do material
        const modalContent = this.modal.querySelector('.modal-content');
        const existingInfo = modalContent.querySelector('.material-info');
        if (existingInfo) {
            existingInfo.remove();
        }
        
        const materialInfo = document.createElement('div');
        materialInfo.className = 'material-info';
        materialInfo.innerHTML = `
            <div style="background: #f7fafc; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #e53e3e;">
                <strong>Material:</strong> ${material.nome}<br>
                <strong>Quantidade:</strong> ${material.quantidade} unidades<br>
                <strong>Valor:</strong> R$ ${parseFloat(material.valor).toFixed(2).replace('.', ',')}
            </div>
        `;
        
        const paragraph = modalContent.querySelector('p');
        paragraph.insertAdjacentElement('afterend', materialInfo);
        
        this.modal.style.display = 'block';
        
        // Focar no botão cancelar por segurança
        setTimeout(() => {
            document.getElementById('cancel-delete').focus();
        }, 100);
    }

    async confirmDelete() {
        if (!this.materialToDelete) return;
        
        const material = this.materials.find(m => m.id == this.materialToDelete);
        const materialName = material ? material.nome : 'Material';
        
        try {
            // Desabilitar botões do modal
            document.getElementById('confirm-delete').disabled = true;
            document.getElementById('cancel-delete').disabled = true;
            
            // Mostrar loading no botão
            const confirmBtn = document.getElementById('confirm-delete');
            const originalText = confirmBtn.innerHTML;
            confirmBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Excluindo...';
            
            const response = await fetch(`${this.apiUrl}/${this.materialToDelete}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Erro ao excluir material');
            }

            this.closeModal();
            this.showToast(`Material "${materialName}" excluído com sucesso!`);
            this.loadMaterials();

        } catch (error) {
            console.error('Erro:', error);
            this.showToast(`Erro ao excluir "${materialName}": ${error.message}`, 'error');
            
            // Restaurar botões
            document.getElementById('confirm-delete').disabled = false;
            document.getElementById('cancel-delete').disabled = false;
            document.getElementById('confirm-delete').innerHTML = '<i class="fas fa-trash"></i> Excluir';
        }
    }

    closeModal() {
        this.modal.style.display = 'none';
        this.materialToDelete = null;
    }

    resetForm() {
        if (this.form) {
            this.form.reset();
        }
        this.currentEditId = null;
        
        if (this.formTitle) {
            this.formTitle.textContent = 'Adicionar Material';
        }
        
        if (this.submitBtn) {
            this.submitBtn.innerHTML = '<i class="fas fa-save"></i> Salvar';
        }
    }

    handleKeyDown(e) {
        // ESC para fechar modals
        if (e.key === 'Escape') {
            if (this.materialModal && this.materialModal.classList.contains('active')) {
                this.closeMaterialModal();
            } else if (this.confirmModal && this.confirmModal.classList.contains('active')) {
                this.closeConfirmModal();
            } else if (this.currentEditId) {
                this.resetForm();
                this.showToast('Edição cancelada');
            }
        }
        
        // Enter para confirmar exclusão no modal
        if (e.key === 'Enter' && this.modal.style.display === 'block') {
            this.confirmDelete();
        }
    }

    disableActionButtons(disabled) {
        const editButtons = document.querySelectorAll('.btn-edit');
        const deleteButtons = document.querySelectorAll('.btn-delete');
        
        [...editButtons, ...deleteButtons].forEach(button => {
            button.disabled = disabled;
            button.style.opacity = disabled ? '0.6' : '1';
            button.style.pointerEvents = disabled ? 'none' : 'auto';
        });
    }

    // ===== FUNÇÕES DE VENDAS =====
    
    async loadDashboard() {
        try {
            const response = await fetch(`${this.vendasApiUrl}/dashboard`);
            if (!response.ok) return;
            
            const data = await response.json();
            this.updateDashboard(data);
        } catch (error) {
            console.error('Erro ao carregar dashboard:', error);
        }
    }

    updateDashboard(data) {
        const vendas = data.vendas || {};
        const estoque = data.estoque || {};
        
        // Cards do dashboard
        this.totalVendasCount.textContent = vendas.total_vendas || 0;
        this.receitaTotal.textContent = this.formatCurrency(vendas.receita_total || 0);
        this.lucroTotalEl.textContent = this.formatCurrency(vendas.lucro_total || 0);
        
        const margemMedia = vendas.margem_media ? (vendas.margem_media / vendas.receita_total * 100).toFixed(1) : 0;
        this.margemMedia.textContent = `${margemMedia}%`;
        
        // Top produtos
        this.topProductsList.innerHTML = (data.top_produtos || []).map(produto => `
            <tr>
                <td>${this.escapeHtml(produto.nome)}</td>
                <td>${produto.total_vendido}</td>
                <td>${this.formatCurrency(produto.receita)}</td>
                <td>${this.formatCurrency(produto.lucro)}</td>
            </tr>
        `).join('');
        
        // Últimas vendas
        this.loadRecentSales();
    }

    async loadRecentSales() {
        try {
            const response = await fetch(this.vendasApiUrl);
            if (!response.ok) return;
            
            const vendas = await response.json();
            
            this.recentSalesList.innerHTML = vendas.slice(0, 10).map(venda => `
                <tr>
                    <td>${this.escapeHtml(venda.material_nome)}</td>
                    <td>${venda.quantidade}</td>
                    <td>${this.formatCurrency(venda.valor_total_venda)}</td>
                    <td class="lucro">${this.formatCurrency(venda.lucro_total)}</td>
                    <td>${new Date(venda.data_venda).toLocaleDateString('pt-BR')}</td>
                </tr>
            `).join('');
            
        } catch (error) {
            console.error('Erro ao carregar vendas recentes:', error);
        }
    }

    populateMaterialSelect() {
        this.materialSelect.innerHTML = '<option value="">Selecione um material</option>';
        
        this.materials
            .filter(material => material.quantidade > 0)
            .forEach(material => {
                const option = document.createElement('option');
                option.value = material.id;
                option.textContent = `${material.nome} (${material.quantidade} disponível)`;
                option.dataset.quantidade = material.quantidade;
                option.dataset.valorCompra = material.valor_compra || material.valor;
                this.materialSelect.appendChild(option);
            });
    }

    updateSaleInfo() {
        const selectedOption = this.materialSelect.selectedOptions[0];
        
        if (selectedOption && selectedOption.value) {
            const quantidade = parseInt(selectedOption.dataset.quantidade);
            const valorCompra = parseFloat(selectedOption.dataset.valorCompra);
            
            this.estoqueDisponivel.textContent = `Estoque disponível: ${quantidade} unidades`;
            this.valorCompraInfo.textContent = `Valor de compra: R$ ${valorCompra.toFixed(2).replace('.', ',')}`;
            
            this.quantidadeVenda.max = quantidade;
            this.quantidadeVenda.value = Math.min(1, quantidade);
            this.valorVenda.value = (valorCompra * 1.3).toFixed(2); // Margem padrão de 30%
            
            this.calculateSaleTotal();
        } else {
            this.estoqueDisponivel.textContent = '';
            this.valorCompraInfo.textContent = '';
            this.saleSummary.style.display = 'none';
        }
    }

    calculateSaleTotal() {
        const selectedOption = this.materialSelect.selectedOptions[0];
        
        if (!selectedOption || !selectedOption.value) return;
        
        const quantidade = parseInt(this.quantidadeVenda.value) || 0;
        const valorVenda = parseFloat(this.valorVenda.value) || 0;
        const valorCompra = parseFloat(selectedOption.dataset.valorCompra) || 0;
        
        if (quantidade > 0 && valorVenda > 0) {
            const totalVenda = quantidade * valorVenda;
            const lucroUnitario = valorVenda - valorCompra;
            const lucroTotal = quantidade * lucroUnitario;
            const margem = valorVenda > 0 ? ((lucroUnitario / valorVenda) * 100) : 0;
            
            this.totalVenda.textContent = this.formatCurrency(totalVenda);
            this.lucroEstimado.textContent = this.formatCurrency(lucroTotal);
            this.lucroEstimado.className = lucroTotal >= 0 ? 'lucro' : 'lucro negative';
            this.margemLucro.textContent = `${margem.toFixed(1)}%`;
            
            this.saleSummary.style.display = 'block';
        } else {
            this.saleSummary.style.display = 'none';
        }
    }

    async handleSaleSubmit(e) {
        e.preventDefault();
        
        const formData = new FormData(this.salesForm);
        const saleData = {
            material_id: parseInt(formData.get('material_id')),
            quantidade: parseInt(formData.get('quantidade')),
            valor_venda: parseFloat(formData.get('valor_venda'))
        };

        if (!saleData.material_id || !saleData.quantidade || !saleData.valor_venda) {
            this.showToast('Por favor, preencha todos os campos', 'error');
            return;
        }

        try {
            this.showLoading();
            
            const response = await fetch(this.vendasApiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(saleData)
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Erro ao realizar venda');
            }

            const venda = await response.json();
            
            this.showToast(`Venda realizada com sucesso! Lucro: ${this.formatCurrency(venda.lucro_total)}`);
            this.resetSaleForm();
            this.loadMaterials();
            this.loadDashboard();

        } catch (error) {
            console.error('Erro:', error);
            this.showToast(error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    quickSale(materialId) {
        const material = this.materials.find(m => m.id == materialId);
        if (!material || material.quantidade === 0) {
            this.showToast('Material não disponível para venda', 'error');
            return;
        }
        
        this.materialSelect.value = materialId;
        this.updateSaleInfo();
        
        // Scroll para seção de vendas
        document.querySelector('.sales-section').scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });
        
        this.showToast(`Material selecionado: ${material.nome}`, 'success');
    }

    async showMovimentacoes(materialId) {
        try {
            this.showLoading();
            
            const response = await fetch(`${this.vendasApiUrl}/movimentacoes/${materialId}`);
            
            if (!response.ok) {
                throw new Error('Erro ao carregar movimentações');
            }
            
            const movimentacoes = await response.json();
            
            // Criar modal personalizado para movimentações
            this.showMovimentacoesModal(movimentacoes);
            
        } catch (error) {
            console.error('Erro:', error);
            this.showToast('Erro ao carregar histórico de movimentações', 'error');
        } finally {
            this.hideLoading();
        }
    }

    showMovimentacoesModal(movimentacoes) {
        // Criar modal dinâmico
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px; max-height: 80vh; overflow-y: auto;">
                <h3><i class="fas fa-history"></i> Histórico de Movimentações</h3>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Tipo</th>
                                <th>Quantidade</th>
                                <th>Valor Unit.</th>
                                <th>Valor Total</th>
                                <th>Data</th>
                                <th>Observação</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${movimentacoes.map(mov => `
                                <tr>
                                    <td class="${mov.tipo}">
                                        <i class="fas fa-${mov.tipo === 'entrada' ? 'plus' : 'minus'}"></i>
                                        ${mov.tipo.toUpperCase()}
                                    </td>
                                    <td>${mov.quantidade}</td>
                                    <td>${this.formatCurrency(mov.valor_unitario)}</td>
                                    <td>${this.formatCurrency(mov.valor_total)}</td>
                                    <td>${new Date(mov.data_movimentacao).toLocaleDateString('pt-BR')}</td>
                                    <td>${mov.observacao || '-'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                <div class="modal-buttons">
                    <button onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i> Fechar
                    </button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        modal.style.display = 'block';
        
        // Fechar clicando fora
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }

    resetSaleForm() {
        this.salesForm.reset();
        this.saleSummary.style.display = 'none';
        this.estoqueDisponivel.textContent = '';
        this.valorCompraInfo.textContent = '';
    }

    formatCurrency(value) {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value || 0);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.navigationManager = new NavigationManager();
    window.materialManager = new MaterialManager();
});

// Global functions for inline button calls
window.editMaterial = (id) => {
    const material = window.materialManager.materials.find(m => m.id == id);
    if (material) {
        window.materialManager.openMaterialModal(material);
    }
};

window.deleteMaterial = (id) => {
    window.materialManager.openConfirmModal(
        'Tem certeza que deseja excluir este material? Esta ação não pode ser desfeita.',
        () => window.materialManager.deleteMaterial(id)
    );
};

window.quickSale = (id) => {
    // Switch to sales section and select material
    const salesMenuItem = document.querySelector('[data-section="sales"]');
    if (salesMenuItem) {
        salesMenuItem.click();
        
        setTimeout(() => {
            const materialSelect = document.getElementById('material-select');
            if (materialSelect) {
                materialSelect.value = id;
                materialSelect.dispatchEvent(new Event('change'));
            }
        }, 100);
    }
};

window.showMovimentacoes = (id) => window.materialManager.showMovimentacoes(id);