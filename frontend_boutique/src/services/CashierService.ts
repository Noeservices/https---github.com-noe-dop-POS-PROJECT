// src/services/CashierService.ts
import { apiService } from './api';

// Interfaces
export interface User {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  phone2: string;
  address: string;
  is_active: boolean;
  date_joined: string;
  last_login: string | null;
}

export interface Customer {
  id: number;
  user: User;
  loyalty_points: number;
  total_spent: number;
  first_purchase_date: string;
  last_purchase_date: string;
  preferred_store: number;
  is_active: boolean;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  parent: number | null;
  sort_order: number;
  is_active: boolean;
}

export interface ProductVariant {
  id: number;
  name: string;
  barcode: string;
  prix_vente: number;
  prix_reduction: number;
  cost_price: number;
  quantity: number;
  weight: number;
  selection: boolean;
  photo: string | null;
  product: number;
}

export interface StoreProduct {
  id: number;
  store: number;
  product: number;
  store_base_price: number;
  store_compare_price: number;
  store_cost_price: number;
  quantity: number;
  min_stock: number;
  max_stock: number;
  is_active: boolean;
  dlv: string | null;
  dlc: string | null;
  dcr: string | null;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  sku: string;
  cost_price: number;
  base_price: number;
  compare_at_price: number;
  category: Category;
  brand: any | null;
  supplier: any;
  variants: ProductVariant[];
  store_products: StoreProduct[];
  photo: string | null;
  additional_images: string[];
  status: string;
  qt_item: number;
  jour_ecart: number;
  is_active: boolean;
}

export interface PaymentMethod {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
  requires_reference: boolean;
  requires_amount: boolean;
  fee_percentage: number;
  category: string;
}

export interface CashRegister {
  id: number;
  name: string;
  code: string;
  location: string;
  store: number;
  store_name: string;
  is_active: boolean;
  opening_balance: number;
  current_balance: number;
  active_sessions: number;
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  id: string;
  product: Product;
  variant: ProductVariant | null;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface Sale {
  id: number;
  ticket_number: string;
  total_amount: number;
  created_at: string;
}

// Interfaces pour la clôture de caisse
export interface DailySummary {
  totalSales: number;
  totalRevenue: number;
  cashAmount: number;
  cardAmount: number;
  mobileMoneyAmount: number;
  totalTransactions: number;
  averageTicket: number;
  startDate: string;
  endDate: string;
}

export interface CashWithdrawal {
  id?: number;
  amount: number;
  reason: string;
  cash_register_id?: number;
  employee_id: number;
  created_at?: string;
}

export interface CashClosureRequest {
  cash_register_id?: number;
  employee_id: number;
  theoretical_cash: number;
  counted_cash: number;
  discrepancy: number;
  cash_breakdown: { [denomination: string]: number };
  comments: string;
  total_sales: number;
  total_transactions: number;
  start_date: string;
  end_date: string;
}

export interface CashClosure {
  id: number;
  cash_register: number;
  employee: number;
  theoretical_cash: number;
  counted_cash: number;
  discrepancy: number;
  cash_breakdown: { [denomination: string]: number };
  comments: string;
  total_sales: number;
  total_transactions: number;
  status: 'pending' | 'completed' | 'verified';
  created_at: string;
  verified_by?: number;
  verified_at?: string;
}

class CashierService {
  private currentStoreId: number = 1;
  private currentEmployeeId: number = 1;
  private currentCashRegister: CashRegister | null = null;

  // === METHODES DE BASE ===

  setCurrentStoreId(storeId: number) {
    this.currentStoreId = storeId;
  }

  setCurrentEmployeeId(employeeId: number) {
    this.currentEmployeeId = employeeId;
  }

  getCurrentStoreId(): number {
    return this.currentStoreId;
  }

  getCurrentEmployeeId(): number {
    return this.currentEmployeeId;
  }

  // === PRODUITS ===

  async getProducts(storeId?: number, category?: string, search?: string): Promise<Product[]> {
    try {
      const params: any = {};
      const targetStoreId = storeId || this.currentStoreId;
      
      if (targetStoreId) params['store'] = targetStoreId;
      if (category && category !== 'Tous') params['category__name'] = category;
      if (search) params['search'] = search;

      const response = await apiService.get<any>('/products/', { params });
      
      let products: any[] = [];
      if (Array.isArray(response.data)) {
        products = response.data;
      } else if (response.data && typeof response.data === 'object' && 'results' in response.data) {
        products = response.data.results;
      }

      return products.map(product => this.formatProduct(product));
      
    } catch (error: any) {
      console.error('Erreur chargement produits:', error);
      return [];
    }
  }

  private formatProduct(productData: any): Product {
    return {
      id: productData.id || 0,
      name: productData.name || 'Produit sans nom',
      description: productData.description || '',
      sku: productData.sku || `SKU-${productData.id}`,
      cost_price: productData.cost_price || 0,
      base_price: productData.base_price || 0,
      compare_at_price: productData.compare_at_price || 0,
      category: productData.category ? {
        id: productData.category.id,
        name: productData.category.name,
        slug: productData.category.slug,
        description: productData.category.description || '',
        image: productData.category.image,
        parent: productData.category.parent,
        sort_order: productData.category.sort_order || 0,
        is_active: productData.category.is_active !== false
      } : {
        id: 0,
        name: 'Non catégorisé',
        slug: 'non-categorise',
        description: '',
        image: null,
        parent: null,
        sort_order: 0,
        is_active: true
      },
      brand: productData.brand || null,
      supplier: productData.supplier || null,
      variants: Array.isArray(productData.variants) ? productData.variants.map((variant: any) => ({
        id: variant.id,
        name: variant.name || 'Standard',
        barcode: variant.barcode || `BAR-${variant.id}`,
        prix_vente: variant.prix_vente || productData.base_price || 0,
        prix_reduction: variant.prix_reduction || 0,
        cost_price: variant.cost_price || productData.cost_price || 0,
        quantity: variant.quantity || 0,
        weight: variant.weight || 0,
        selection: variant.selection !== false,
        photo: variant.photo,
        product: variant.product || productData.id
      })) : [],
      store_products: Array.isArray(productData.store_products) ? productData.store_products.map((sp: any) => ({
        id: sp.id,
        store: sp.store,
        product: sp.product,
        store_base_price: sp.store_base_price || productData.base_price || 0,
        store_compare_price: sp.store_compare_price || 0,
        store_cost_price: sp.store_cost_price || productData.cost_price || 0,
        quantity: sp.quantity || 0,
        min_stock: sp.min_stock || 0,
        max_stock: sp.max_stock || 0,
        is_active: sp.is_active !== false,
        dlv: sp.dlv,
        dlc: sp.dlc,
        dcr: sp.dcr
      })) : [{
        id: 0,
        store: this.currentStoreId,
        product: productData.id,
        store_base_price: productData.base_price || 0,
        store_compare_price: productData.compare_at_price || 0,
        store_cost_price: productData.cost_price || 0,
        quantity: productData.quantity || 10,
        min_stock: 5,
        max_stock: 100,
        is_active: true,
        dlv: null,
        dlc: null,
        dcr: null
      }],
      photo: productData.photo,
      additional_images: productData.additional_images || [],
      status: productData.status || 'active',
      qt_item: productData.qt_item || 1,
      jour_ecart: productData.jour_ecart || 0,
      is_active: productData.is_active !== false
    };
  }

  // === CATEGORIES ===

  async getCategories(storeId?: number): Promise<Category[]> {
    try {
      const params: any = {};
      const targetStoreId = storeId || this.currentStoreId;
      if (targetStoreId) params['store'] = targetStoreId;

      const response = await apiService.get<any>('/categories/', { params });
      
      let categories: any[] = [];
      if (Array.isArray(response.data)) {
        categories = response.data;
      } else if (response.data && typeof response.data === 'object' && 'results' in response.data) {
        categories = response.data.results;
      }

      return categories;
      
    } catch (error: any) {
      console.error('Erreur chargement catégories:', error);
      return [];
    }
  }

  // === METHODES DE PAIEMENT ===

  async getPaymentMethods(storeId?: number): Promise<PaymentMethod[]> {
    try {
      const params: any = {};
      const targetStoreId = storeId || this.currentStoreId;
      if (targetStoreId) params['store'] = targetStoreId;

      const response = await apiService.get<any>('/payment-methods/', { params });
      
      let methods: any[] = [];
      if (Array.isArray(response.data)) {
        methods = response.data;
      } else if (response.data && typeof response.data === 'object' && 'results' in response.data) {
        methods = response.data.results;
      }

      return methods.length > 0 ? methods : this.getDefaultPaymentMethods();
      
    } catch (error: any) {
      console.error('Erreur chargement méthodes paiement:', error);
      return this.getDefaultPaymentMethods();
    }
  }

  private getDefaultPaymentMethods(): PaymentMethod[] {
    return [
      { 
        id: 1, 
        name: 'Espèces', 
        code: 'cash', 
        is_active: true, 
        requires_reference: false, 
        requires_amount: true,
        fee_percentage: 0,
        category: 'cash'
      },
      { 
        id: 2, 
        name: 'Carte Bancaire', 
        code: 'card', 
        is_active: true, 
        requires_reference: true, 
        requires_amount: false,
        fee_percentage: 1.5,
        category: 'card'
      },
      { 
        id: 3, 
        name: 'Wave', 
        code: 'wave', 
        is_active: true, 
        requires_reference: true, 
        requires_amount: false,
        fee_percentage: 1.0,
        category: 'mobile'
      },
      { 
        id: 4, 
        name: 'Orange Money', 
        code: 'orange_money', 
        is_active: true, 
        requires_reference: true, 
        requires_amount: false,
        fee_percentage: 1.0,
        category: 'mobile'
      }
    ];
  }

  // === CAISSES ===

  async getCashRegisters(storeId?: number): Promise<CashRegister[]> {
    try {
      const params: any = {};
      const targetStoreId = storeId || this.currentStoreId;
      if (targetStoreId) params['store'] = targetStoreId;

      const response = await apiService.get<any>('/caisses/', { params });
      
      let registers: any[] = [];
      if (Array.isArray(response.data)) {
        registers = response.data;
      } else if (response.data && typeof response.data === 'object' && 'results' in response.data) {
        registers = response.data.results;
      }

      if (registers.length > 0 && !this.currentCashRegister) {
        this.currentCashRegister = registers[0];
      }
      
      return registers;
      
    } catch (error: any) {
      console.error('Erreur chargement caisses:', error);
      return [];
    }
  }

  async getCurrentCashRegister(): Promise<CashRegister | null> {
    if (this.currentCashRegister) {
      return this.currentCashRegister;
    }
    
    const registers = await this.getCashRegisters();
    return registers.length > 0 ? registers[0] : null;
  }

  // === SESSIONS DE CAISSE ===

  async startCashSession(cashRegisterId: number): Promise<{ session_id: string }> {
    try {
      const response = await apiService.post('/cash-sessions/', {
        cash_register: cashRegisterId,
        employee: this.currentEmployeeId,
        opening_balance: 0
      });
      return { session_id: response.data.id };
    } catch (error: any) {
      console.error('Erreur démarrage session:', error);
      // Simulation de session en cas d'erreur
      const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      return { session_id: sessionId };
    }
  }

  // === VENTES ===

  async processSale(saleData: {
    cart: CartItem[];
    customerId: number | null;
    payments: Array<{
      payment_method_id: number;
      amount: number;
      transaction_reference?: string;
    }>;
    cash_register_id: number;
    cash_session_id: string;
  }): Promise<Sale> {
    try {
      const subtotal = saleData.cart.reduce((sum, item) => sum + item.line_total, 0);
      const taxAmount = subtotal * 0.20;
      const totalAmount = subtotal + taxAmount;

      // Format simple pour l'API
      const requestData = {
        ticket_number: `TICKET-${Date.now()}`,
        store: this.currentStoreId,
        employee: this.currentEmployeeId,
        caisse: saleData.cash_register_id,
        subtotal: parseFloat(subtotal.toFixed(2)),
        tax_amount: parseFloat(taxAmount.toFixed(2)),
        total_amount: parseFloat(totalAmount.toFixed(2)),
        status: 'completed',
        customer: saleData.customerId,
        items: saleData.cart.map(item => ({
          product: item.product.id,
          variant: item.variant?.id || null,
          quantity: item.quantity,
          unit_price: parseFloat(item.unit_price.toFixed(2)),
          line_total: parseFloat(item.line_total.toFixed(2))
        })),
        payments: saleData.payments.map(payment => ({
          payment_method: payment.payment_method_id,
          amount: parseFloat(payment.amount.toFixed(2)),
          transaction_reference: payment.transaction_reference || ''
        }))
      };

      const response = await apiService.post<any>('/sales/', requestData);
      return response.data;

    } catch (error: any) {
      console.error('Erreur traitement vente, simulation...', error);
      
      // Simulation de vente
      const simulatedSale: Sale = {
        id: Date.now(),
        ticket_number: `SIM-${Date.now()}`,
        total_amount: saleData.cart.reduce((sum, item) => sum + item.line_total, 0) * 1.20,
        created_at: new Date().toISOString()
      };
      
      return simulatedSale;
    }
  }

  // === CLIENTS ===

  async searchCustomers(query: string, storeId?: number): Promise<Customer[]> {
    try {
      const params: any = { 'search': query };
      const targetStoreId = storeId || this.currentStoreId;
      if (targetStoreId) params['store'] = targetStoreId;

      const response = await apiService.get<any>('/customers/', { params });
      
      let customers: any[] = [];
      if (Array.isArray(response.data)) {
        customers = response.data;
      } else if (response.data && typeof response.data === 'object' && 'results' in response.data) {
        customers = response.data.results;
      }

      return customers;
      
    } catch (error: any) {
      console.error('Erreur recherche clients:', error);
      return [];
    }
  }

  // === SCAN CODE-BARRES ===

  async scanBarcode(barcode: string, storeId: number): Promise<{
    success: boolean;
    product: Product | null;
    variant: ProductVariant | null;
    message: string;
  }> {
    try {
      return await this.manualBarcodeSearch(barcode, storeId);
    } catch (error: any) {
      return {
        success: false,
        product: null,
        variant: null,
        message: 'Erreur lors du scan'
      };
    }
  }

  private async manualBarcodeSearch(barcode: string, storeId: number): Promise<{
    success: boolean;
    product: Product | null;
    variant: ProductVariant | null;
    message: string;
  }> {
    try {
      const products = await this.getProducts(storeId);
      
      for (const product of products) {
        for (const variant of product.variants) {
          if (variant.barcode === barcode) {
            return {
              success: true,
              product: product,
              variant: variant,
              message: 'Produit trouvé par code-barres'
            };
          }
        }
        
        if (product.sku === barcode) {
          return {
            success: true,
            product: product,
            variant: product.variants[0] || null,
            message: 'Produit trouvé par SKU'
          };
        }

        if (product.id.toString() === barcode) {
          return {
            success: true,
            product: product,
            variant: product.variants[0] || null,
            message: 'Produit trouvé par ID'
          };
        }
      }
      
      return {
        success: false,
        product: null,
        variant: null,
        message: 'Aucun produit trouvé avec ce code-barres'
      };
      
    } catch (error) {
      return {
        success: false,
        product: null,
        variant: null,
        message: 'Erreur lors de la recherche'
      };
    }
  }

  // === CLOTURE DE CAISSE ===

  async getDailySummary(storeId?: number, date?: string): Promise<DailySummary> {
    try {
      const targetStoreId = storeId || this.currentStoreId;
      const targetDate = date || new Date().toISOString().split('T')[0];
      
      const params = {
        store: targetStoreId,
        date: targetDate
      };

      const response = await apiService.get<any>('/cash-closures/daily-summary/', { params });
      
      if (response.data) {
        return response.data;
      }

      // Fallback si l'API ne retourne pas de données
      return this.getMockDailySummary();
      
    } catch (error: any) {
      console.error('Erreur récupération récapitulatif:', error);
      // Retourner des données mockées en attendant l'implémentation backend
      return this.getMockDailySummary();
    }
  }

  private getMockDailySummary(): DailySummary {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    return {
      totalSales: 154250,
      totalRevenue: 187500,
      cashAmount: 87500,
      cardAmount: 65000,
      mobileMoneyAmount: 35000,
      totalTransactions: 24,
      averageTicket: 7812,
      startDate: startOfDay.toISOString(),
      endDate: today.toISOString()
    };
  }

  async recordCashWithdrawal(withdrawal: CashWithdrawal): Promise<CashWithdrawal> {
    try {
      const withdrawalData = {
        ...withdrawal,
        store: this.currentStoreId,
        created_at: new Date().toISOString()
      };

      const response = await apiService.post<CashWithdrawal>('/cash-withdrawals/', withdrawalData);
      return response.data;
      
    } catch (error: any) {
      console.error('Erreur enregistrement retrait:', error);
      // Simulation en cas d'erreur
      return {
        ...withdrawal,
        id: Date.now(),
        created_at: new Date().toISOString()
      };
    }
  }

  async finalizeCashClosure(closureData: CashClosureRequest): Promise<CashClosure> {
    try {
      const completeClosureData = {
        ...closureData,
        store: this.currentStoreId,
        status: 'completed',
        start_date: new Date().toISOString(),
        end_date: new Date().toISOString()
      };

      const response = await apiService.post<CashClosure>('/cash-closures/', completeClosureData);
      return response.data;
      
    } catch (error: any) {
      console.error('Erreur finalisation clôture:', error);
      // Simulation en cas d'erreur
      return {
        id: Date.now(),
        cash_register: closureData.cash_register_id || 0,
        employee: closureData.employee_id,
        theoretical_cash: closureData.theoretical_cash,
        counted_cash: closureData.counted_cash,
        discrepancy: closureData.discrepancy,
        cash_breakdown: closureData.cash_breakdown,
        comments: closureData.comments,
        total_sales: closureData.total_sales,
        total_transactions: closureData.total_transactions,
        status: 'completed',
        created_at: new Date().toISOString()
      };
    }
  }

  async getCashClosures(storeId?: number, limit: number = 10): Promise<CashClosure[]> {
    try {
      const targetStoreId = storeId || this.currentStoreId;
      const params = {
        store: targetStoreId,
        limit
      };

      const response = await apiService.get<any>('/cash-closures/', { params });
      
      let closures: any[] = [];
      if (Array.isArray(response.data)) {
        closures = response.data;
      } else if (response.data && typeof response.data === 'object' && 'results' in response.data) {
        closures = response.data.results;
      }

      return closures;
      
    } catch (error: any) {
      console.error('Erreur récupération clôtures:', error);
      return [];
    }
  }

  async getCashWithdrawals(storeId?: number, date?: string): Promise<CashWithdrawal[]> {
    try {
      const targetStoreId = storeId || this.currentStoreId;
      const targetDate = date || new Date().toISOString().split('T')[0];
      
      const params = {
        store: targetStoreId,
        date: targetDate
      };

      const response = await apiService.get<any>('/cash-withdrawals/', { params });
      
      let withdrawals: any[] = [];
      if (Array.isArray(response.data)) {
        withdrawals = response.data;
      } else if (response.data && typeof response.data === 'object' && 'results' in response.data) {
        withdrawals = response.data.results;
      }

      return withdrawals;
      
    } catch (error: any) {
      console.error('Erreur récupération retraits:', error);
      return [];
    }
  }

  // === UTILITAIRES ===

  calculateFinalPrice(product: Product, variant: ProductVariant | null, storeId: number): number {
    if (variant) {
      if (variant.prix_reduction && variant.prix_reduction > 0) {
        return variant.prix_reduction;
      }
      if (variant.prix_vente && variant.prix_vente > 0) {
        return variant.prix_vente;
      }
    }
    
    const storeProduct = product.store_products?.find(sp => sp.store === storeId && sp.is_active);
    if (storeProduct) {
      if (storeProduct.store_compare_price && storeProduct.store_compare_price > 0) {
        return storeProduct.store_compare_price;
      }
      if (storeProduct.store_base_price && storeProduct.store_base_price > 0) {
        return storeProduct.store_base_price;
      }
    }
    
    if (product.compare_at_price && product.compare_at_price > 0) {
      return product.compare_at_price;
    }
    
    return product.base_price || 0;
  }

  calculateChange(amountReceived: number, totalAmount: number): number {
    return Math.max(0, amountReceived - totalAmount);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  }

  generateCartItemId(): string {
    return `cart_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  validatePayment(method: PaymentMethod, amount: string, reference: string, total: number): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    const amountValue = parseFloat(amount) || 0;

    if (method.requires_amount) {
      if (!amount) {
        errors.push('Montant requis');
      } else if (amountValue < total) {
        errors.push('Montant insuffisant');
      }
    }

    if (method.requires_reference && !reference) {
      errors.push('Référence de transaction requise');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  getPaymentMethodConfig(methodCode: string) {
    const configs: {[key: string]: {placeholder: string; helpText: string}} = {
      cash: {
        placeholder: 'Montant reçu en espèces',
        helpText: 'Entrez le montant donné par le client'
      },
      wave: {
        placeholder: 'Référence Wave (ex: WV-123456)',
        helpText: 'Référence de transaction Wave'
      },
      orange_money: {
        placeholder: 'Référence Orange Money (ex: OM-789012)',
        helpText: 'Référence de transaction Orange Money'
      },
      card: {
        placeholder: 'Numéro d\'autorisation',
        helpText: 'Code d\'autorisation de la transaction carte'
      }
    };

    return configs[methodCode] || {
      placeholder: 'Référence de transaction',
      helpText: 'Référence de transaction'
    };
  }

  clearCache(): void {
    this.currentCashRegister = null;
  }
}

export const cashierService = new CashierService();
export default cashierService;