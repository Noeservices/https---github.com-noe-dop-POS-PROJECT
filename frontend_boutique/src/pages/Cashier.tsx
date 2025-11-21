// src/components/Cashier.tsx
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  ShoppingCart, Plus, Minus, Trash2, CreditCard, Search, X,
  Banknote, Barcode, User, Scan, Loader, Package, Tag,
  AlertCircle, CheckCircle, RefreshCw, Store, Smartphone,
  Receipt, Calculator, Clock, DollarSign, Archive
} from 'lucide-react';
import cashierService, { 
  Product, ProductVariant, Customer, PaymentMethod, CartItem, CashRegister
} from '../services/CashierService';

// Interfaces pour la clôture de caisse
interface DailySummary {
  totalSales: number;
  totalRevenue: number;
  cashAmount: number;
  cardAmount: number;
  mobileMoneyAmount: number;
  totalTransactions: number;
  averageTicket: number;
}

interface CashClosureData {
  cashCount: {
    [denomination: string]: number;
  };
  totalCash: number;
  discrepancies: number;
  comments: string;
}

interface CashWithdrawal {
  amount: number;
  reason: string;
  cash_register_id?: number;
  employee_id: number;
}

interface CashClosureRequest {
  cash_register_id?: number;
  employee_id: number;
  theoretical_cash: number;
  counted_cash: number;
  discrepancy: number;
  cash_breakdown: { [denomination: string]: number };
  comments: string;
  total_sales: number;
  total_transactions: number;
}

// Composants UI
const Notification: React.FC<{
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  onClose: () => void;
}> = ({ type, message, onClose }) => {
  const styles = {
    success: { bg: 'bg-green-50 border-green-200', text: 'text-green-800', icon: <CheckCircle className="w-5 h-5 text-green-500" /> },
    error: { bg: 'bg-red-50 border-red-200', text: 'text-red-800', icon: <AlertCircle className="w-5 h-5 text-red-500" /> },
    warning: { bg: 'bg-yellow-50 border-yellow-200', text: 'text-yellow-800', icon: <AlertCircle className="w-5 h-5 text-yellow-500" /> },
    info: { bg: 'bg-blue-50 border-blue-200', text: 'text-blue-800', icon: <AlertCircle className="w-5 h-5 text-blue-500" /> }
  };

  const { bg, text, icon } = styles[type];

  return (
    <div className={`fixed top-4 right-4 p-4 border rounded-lg shadow-lg z-50 ${bg} ${text} flex items-center space-x-3 min-w-80 animate-in slide-in-from-right duration-300`}>
      {icon}
      <span className="flex-1 text-sm">{message}</span>
      <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

const LoadingSpinner: React.FC<{ message?: string }> = ({ message = "Chargement de la caisse..." }) => (
  <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full text-center">
      <div className="flex items-center justify-center mb-4">
        <Loader className="w-8 h-8 animate-spin text-blue-600 mr-3" />
        <span className="text-lg font-semibold text-gray-900">Caisse en ligne</span>
      </div>
      <p className="text-gray-600 mb-4">{message}</p>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div className="bg-blue-600 h-2 rounded-full transition-all duration-300 animate-pulse" style={{ width: '80%' }}></div>
      </div>
    </div>
  </div>
);

const ProductCard: React.FC<{
  product: Product;
  onAddToCart: (product: Product, variant: ProductVariant | null) => void;
}> = React.memo(({ product, onAddToCart }) => {
  const hasVariants = product.variants && product.variants.length > 0;
  const activeVariant = hasVariants 
    ? product.variants.find(v => v.selection) || product.variants[0]
    : null;
  
  const finalPrice = cashierService.calculateFinalPrice(product, activeVariant, cashierService.getCurrentStoreId());
  const categoryName = product.category?.name || 'Non catégorisé';
  const hasDiscount = activeVariant?.prix_reduction && activeVariant.prix_reduction !== activeVariant?.prix_vente;
  const stockInfo = product.store_products?.[0];
  const isLowStock = stockInfo?.quantity !== undefined && stockInfo.quantity <= (stockInfo.min_stock || 5);

  const handleClick = () => {
    onAddToCart(product, activeVariant);
  };

  return (
    <button
      onClick={handleClick}
      className="p-3 border border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all duration-200 text-left w-full h-full flex flex-col group"
    >
      <div className="aspect-square bg-gray-100 rounded-lg mb-2 flex items-center justify-center overflow-hidden flex-shrink-0">
        {product.photo ? (
          <img 
            src={product.photo} 
            alt={product.name}
            className="w-full h-full object-cover rounded-lg transition-transform group-hover:scale-105"
            loading="lazy"
          />
        ) : hasVariants && product.variants[0]?.photo ? (
          <img 
            src={product.variants[0].photo} 
            alt={product.name}
            className="w-full h-full object-cover rounded-lg transition-transform group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <Package className="text-gray-400" size={32} />
        )}
      </div>
      
      <div className="flex-1 flex flex-col min-h-0">
        <h3 className="font-medium text-gray-900 group-hover:text-blue-600 truncate text-sm mb-1">
          {product.name}
        </h3>
        
        <p className="text-xs text-gray-500 mb-1 truncate">{categoryName}</p>
        
        <div className="text-xs text-gray-400 mb-2 flex items-center">
          <Barcode size={10} className="mr-1" />
          {product.sku}
        </div>

        <div className="flex justify-between items-center mt-auto">
          <span className={`font-semibold text-sm ${hasDiscount ? 'text-green-600' : 'text-gray-900'}`}>
            {cashierService.formatCurrency(finalPrice)}
          </span>
          {hasDiscount && activeVariant?.prix_vente && (
            <span className="text-xs text-red-500 line-through">
              {cashierService.formatCurrency(activeVariant.prix_vente)}
            </span>
          )}
        </div>

        {hasVariants && product.variants.length > 1 && (
          <div className="text-xs text-blue-600 mt-1 flex items-center">
            <Tag size={10} className="mr-1" />
            {product.variants.length} variante{product.variants.length > 1 ? 's' : ''}
          </div>
        )}

        {stockInfo?.quantity !== undefined && (
          <div className={`text-xs mt-1 ${isLowStock ? 'text-orange-600 font-medium' : 'text-gray-500'}`}>
            Stock: {stockInfo.quantity}
            {isLowStock && ' • Faible'}
          </div>
        )}
      </div>
    </button>
  );
});

const CartItemComponent: React.FC<{
  item: CartItem;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
}> = React.memo(({ item, onUpdateQuantity, onRemove }) => {
  const handleDecrease = () => onUpdateQuantity(item.id, item.quantity - 1);
  const handleIncrease = () => onUpdateQuantity(item.id, item.quantity + 1);
  const handleRemove = () => onRemove(item.id);

  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
      <div className="flex-1 min-w-0">
        <div className="font-medium text-gray-900 truncate text-sm">
          {item.product.name}
        </div>
        {item.variant && (
          <div className="text-xs text-gray-600">{item.variant.name}</div>
        )}
        <div className="text-xs text-gray-600">
          {cashierService.formatCurrency(item.unit_price)} x {item.quantity}
        </div>
        <div className="text-green-600 font-semibold text-sm">
          {cashierService.formatCurrency(item.line_total)}
        </div>
      </div>
      
      <div className="flex items-center space-x-2 ml-3">
        <button
          onClick={handleDecrease}
          className="p-1 rounded-full bg-gray-200 hover:bg-gray-300 transition-colors"
          aria-label="Réduire la quantité"
        >
          <Minus size={14} />
        </button>
        
        <span className="w-6 text-center font-medium text-gray-900 text-sm">
          {item.quantity}
        </span>
        
        <button
          onClick={handleIncrease}
          className="p-1 rounded-full bg-gray-200 hover:bg-gray-300 transition-colors"
          aria-label="Augmenter la quantité"
        >
          <Plus size={14} />
        </button>
        
        <button
          onClick={handleRemove}
          className="p-1 text-red-500 hover:bg-red-50 rounded-full ml-2 transition-colors"
          aria-label="Supprimer l'article"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
});

// Composant principal
const Cashier: React.FC = () => {
  // États principaux
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('Tous');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [currentCashRegister, setCurrentCashRegister] = useState<CashRegister | null>(null);
  const [currentSessionId, setCurrentSessionId] = useState<string>('');
  
  // États données
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>(['Tous']);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  
  // États UI
  const [isPaymentMethodsModalOpen, setIsPaymentMethodsModalOpen] = useState(false);
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isBarcodeModalOpen, setIsBarcodeModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'warning' | 'info'; message: string } | null>(null);
  
  // États paiements
  const [paymentAmounts, setPaymentAmounts] = useState<{[key: number]: string}>({});
  const [paymentReferences, setPaymentReferences] = useState<{[key: number]: string}>({});

  // États pour la clôture de caisse
  const [isClosureModalOpen, setIsClosureModalOpen] = useState(false);
  const [dailySummary, setDailySummary] = useState<DailySummary | null>(null);
  const [cashClosureData, setCashClosureData] = useState<CashClosureData>({
    cashCount: {
      '10000': 0,
      '5000': 0,
      '2000': 0,
      '1000': 0,
      '500': 0,
      '200': 0,
      '100': 0,
      '50': 0,
      '25': 0,
      '10': 0,
      '5': 0
    },
    totalCash: 0,
    discrepancies: 0,
    comments: ''
  });
  const [withdrawalAmount, setWithdrawalAmount] = useState('');
  const [withdrawalReason, setWithdrawalReason] = useState('');
  const [processingClosure, setProcessingClosure] = useState(false);

  // Références
  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const initialLoadRef = useRef(false);

  // Configuration
  const currentStoreId = 1;
  const currentEmployeeId = 1;

  // Notifications
  const showNotification = useCallback((type: 'success' | 'error' | 'warning' | 'info', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  }, []);

  // Gestion panier
  const addToCart = useCallback((product: Product, variant: ProductVariant | null = null) => {
    const unitPrice = cashierService.calculateFinalPrice(product, variant, currentStoreId);
    
    setCart(prevCart => {
      const existingItem = prevCart.find(item => 
        item.product.id === product.id && 
        item.variant?.id === variant?.id
      );

      if (existingItem) {
        return prevCart.map(item =>
          item.id === existingItem.id
            ? { 
                ...item, 
                quantity: item.quantity + 1,
                line_total: (item.quantity + 1) * item.unit_price
              }
            : item
        );
      }

      const newItem: CartItem = {
        id: cashierService.generateCartItemId(),
        product,
        variant: variant,
        quantity: 1,
        unit_price: unitPrice,
        line_total: unitPrice
      };

      return [...prevCart, newItem];
    });
  }, [currentStoreId]);

  const updateQuantity = useCallback((id: string, newQuantity: number) => {
    if (newQuantity < 1) {
      removeFromCart(id);
      return;
    }
    
    setCart(prevCart =>
      prevCart.map(item =>
        item.id === id 
          ? { 
              ...item, 
              quantity: newQuantity,
              line_total: newQuantity * item.unit_price
            }
          : item
      )
    );
  }, []);

  const removeFromCart = useCallback((id: string) => {
    setCart(prevCart => prevCart.filter(item => item.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setSelectedCustomer(null);
    setPaymentAmounts({});
    setPaymentReferences({});
    showNotification('info', 'Panier vidé');
  }, [showNotification]);

  // Fonctions pour la clôture de caisse
  const fetchDailySummary = useCallback(async () => {
    try {
      // Simulation des données de récapitulatif basées sur les ventes réelles
      const mockSummary: DailySummary = {
        totalSales: cart.reduce((sum, item) => sum + item.line_total, 0) * 1.20, // Avec TVA
        totalRevenue: cart.reduce((sum, item) => sum + item.line_total, 0) * 1.20,
        cashAmount: cart.reduce((sum, item) => sum + item.line_total, 0) * 0.5, // 50% en espèces
        cardAmount: cart.reduce((sum, item) => sum + item.line_total, 0) * 0.3, // 30% en carte
        mobileMoneyAmount: cart.reduce((sum, item) => sum + item.line_total, 0) * 0.2, // 20% mobile
        totalTransactions: cart.length > 0 ? Math.floor(Math.random() * 10) + 1 : 0,
        averageTicket: cart.length > 0 ? (cart.reduce((sum, item) => sum + item.line_total, 0) * 1.20) / cart.length : 0
      };
      setDailySummary(mockSummary);
    } catch (error) {
      console.error('Erreur récupération récapitulatif:', error);
      showNotification('error', 'Erreur lors du chargement du récapitulatif');
    }
  }, [cart, showNotification]);

  const handleCashWithdrawal = useCallback(async () => {
    if (!withdrawalAmount || parseFloat(withdrawalAmount) <= 0) {
      showNotification('error', 'Veuillez saisir un montant valide');
      return;
    }

    try {
      const withdrawalData: CashWithdrawal = {
        amount: parseFloat(withdrawalAmount),
        reason: withdrawalReason,
        cash_register_id: currentCashRegister?.id,
        employee_id: currentEmployeeId
      };

      // Utilisation de l'API existante pour enregistrer le retrait
      await cashierService.recordCashWithdrawal(withdrawalData);
      
      showNotification('success', `Retrait de ${cashierService.formatCurrency(parseFloat(withdrawalAmount))} effectué`);
      setWithdrawalAmount('');
      setWithdrawalReason('');
      // Recharger le récapitulatif
      await fetchDailySummary();
    } catch (error: any) {
      showNotification('error', error.message || 'Erreur lors du retrait');
    }
  }, [withdrawalAmount, withdrawalReason, currentCashRegister, currentEmployeeId, showNotification, fetchDailySummary]);

  const handleFinalClosure = useCallback(async () => {
    if (!dailySummary || !currentCashRegister) return;

    try {
      setProcessingClosure(true);

      // Calculer le total compté
      const totalCounted = Object.entries(cashClosureData.cashCount).reduce(
        (total, [denomination, count]) => total + (parseInt(denomination) * count),
        0
      );

      const closureData: CashClosureRequest = {
        cash_register_id: currentCashRegister.id,
        employee_id: currentEmployeeId,
        theoretical_cash: dailySummary.cashAmount,
        counted_cash: totalCounted,
        discrepancy: totalCounted - dailySummary.cashAmount,
        cash_breakdown: cashClosureData.cashCount,
        comments: cashClosureData.comments,
        total_sales: dailySummary.totalSales,
        total_transactions: dailySummary.totalTransactions
      };

      await cashierService.finalizeCashClosure(closureData);
      
      showNotification('success', 'Clôture de caisse effectuée avec succès');
      setIsClosureModalOpen(false);
      // Réinitialiser les données
      setCashClosureData({
        cashCount: {
          '10000': 0,
          '5000': 0,
          '2000': 0,
          '1000': 0,
          '500': 0,
          '200': 0,
          '100': 0,
          '50': 0,
          '25': 0,
          '10': 0,
          '5': 0
        },
        totalCash: 0,
        discrepancies: 0,
        comments: ''
      });
    } catch (error: any) {
      showNotification('error', error.message || 'Erreur lors de la clôture');
    } finally {
      setProcessingClosure(false);
    }
  }, [dailySummary, cashClosureData, currentCashRegister, currentEmployeeId, showNotification]);

  // Mettre à jour le total compté quand le décompte change
  useEffect(() => {
    const total = Object.entries(cashClosureData.cashCount).reduce(
      (sum, [denomination, count]) => sum + (parseInt(denomination) * count),
      0
    );
    setCashClosureData(prev => ({
      ...prev,
      totalCash: total,
      discrepancies: dailySummary ? total - dailySummary.cashAmount : 0
    }));
  }, [cashClosureData.cashCount, dailySummary]);

  // Charger le récapitulatif quand la modal s'ouvre
  useEffect(() => {
    if (isClosureModalOpen) {
      fetchDailySummary();
    }
  }, [isClosureModalOpen, fetchDailySummary]);

  // Scan automatique
  const handleAutoScan = useCallback(async (barcode: string) => {
    if (!barcode.trim() || scanning) return;

    try {
      setScanning(true);
      
      const scanResult = await cashierService.scanBarcode(barcode, currentStoreId);
      
      if (scanResult.success && scanResult.product) {
        addToCart(scanResult.product, scanResult.variant);
        setBarcodeInput('');
        setIsBarcodeModalOpen(false);
        showNotification('success', `✅ ${scanResult.product.name} ajouté au panier`);
      } else {
        showNotification('error', scanResult.message || '❌ Produit non trouvé');
        barcodeInputRef.current?.focus();
      }
    } catch (error: any) {
      showNotification('error', error.message || '❌ Erreur lors du scan');
      barcodeInputRef.current?.focus();
    } finally {
      setScanning(false);
    }
  }, [currentStoreId, addToCart, showNotification, scanning]);

  // Chargement initial
  useEffect(() => {
    if (initialLoadRef.current) return;
    
    const loadInitialData = async () => {
      try {
        initialLoadRef.current = true;
        setLoading(true);

        cashierService.setCurrentStoreId(currentStoreId);
        cashierService.setCurrentEmployeeId(currentEmployeeId);

        const [cashRegister, productsData, categoriesData, paymentMethodsData] = await Promise.all([
          cashierService.getCurrentCashRegister(),
          cashierService.getProducts(currentStoreId),
          cashierService.getCategories(currentStoreId),
          cashierService.getPaymentMethods(currentStoreId)
        ]);

        if (cashRegister) {
          const session = await cashierService.startCashSession(cashRegister.id);
          setCurrentSessionId(session.session_id);
        }

        setCurrentCashRegister(cashRegister);
        setProducts(productsData);
        setPaymentMethods(paymentMethodsData);

        const categoryNames = ['Tous'];
        if (categoriesData && Array.isArray(categoriesData)) {
          categoriesData.forEach((category: any) => {
            if (category?.name) {
              categoryNames.push(category.name);
            }
          });
        }
        setCategories(categoryNames);
        
        showNotification('success', `Caisse ${cashRegister?.name || 'Principale'} prête !`);
        
      } catch (error) {
        console.error('Erreur chargement données:', error);
        showNotification('error', 'Erreur lors du chargement des données');
        initialLoadRef.current = false;
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, [currentStoreId, currentEmployeeId, showNotification]);

  // Recherche produits
  useEffect(() => {
    if (!initialLoadRef.current) return;

    const searchProducts = async () => {
      if (searchTerm.length > 0 && searchTerm.length < 2) return;
      
      try {
        const searchResults = await cashierService.getProducts(
          currentStoreId, 
          activeCategory === 'Tous' ? undefined : activeCategory, 
          searchTerm || undefined
        );
        setProducts(searchResults);
      } catch (error) {
        console.error('Erreur recherche produits:', error);
        showNotification('error', 'Erreur lors de la recherche');
      }
    };

    const debounceTimer = setTimeout(searchProducts, 400);
    return () => clearTimeout(debounceTimer);
  }, [searchTerm, activeCategory, currentStoreId, showNotification]);

  // Rechargement
  const handleReload = useCallback(() => {
    initialLoadRef.current = false;
    cashierService.clearCache();
    
    setProducts([]);
    setCategories(['Tous']);
    setPaymentMethods([]);
    setCurrentCashRegister(null);
    setLoading(true);
    
    showNotification('info', 'Rechargement des données...');
  }, [showNotification]);

  // Clients
  const searchCustomers = useCallback(async (query: string) => {
    if (query.length > 2) {
      try {
        const results = await cashierService.searchCustomers(query, currentStoreId);
        setCustomers(results);
      } catch (error) {
        console.error('Erreur recherche clients:', error);
        setCustomers([]);
        showNotification('error', 'Erreur lors de la recherche de clients');
      }
    } else {
      setCustomers([]);
    }
  }, [currentStoreId, showNotification]);

  const selectCustomer = useCallback((customer: Customer) => {
    setSelectedCustomer(customer);
    setIsCustomerModalOpen(false);
    showNotification('success', 'Client sélectionné');
  }, [showNotification]);

  // Calculs financiers
  const financials = useMemo(() => {
    const subtotal = cart.reduce((total, item) => total + item.line_total, 0);
    const taxAmount = subtotal * 0.20;
    const total = subtotal + taxAmount;

    return { subtotal, taxAmount, total };
  }, [cart]);

  const { subtotal, taxAmount, total } = financials;
  const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);

  // Gestion paiements
  const handleAmountChange = useCallback((methodId: number, amount: string) => {
    setPaymentAmounts(prev => ({ ...prev, [methodId]: amount }));
  }, []);

  const handleReferenceChange = useCallback((methodId: number, reference: string) => {
    setPaymentReferences(prev => ({ ...prev, [methodId]: reference }));
  }, []);

  // Traitement paiement
  const processPayment = async (method: PaymentMethod) => {
    const amount = paymentAmounts[method.id] || '';
    const reference = paymentReferences[method.id] || '';
    const amountValue = parseFloat(amount) || 0;

    // Pour les paiements électroniques, le montant est le total de la vente
    // Pour les espèces, le montant est celui saisi par le caissier
    const paymentAmount = method.code === 'cash' ? amountValue : total;

    const validation = cashierService.validatePayment(method, amount, reference, total);
    if (!validation.isValid) {
      showNotification('error', validation.errors[0]);
      return;
    }

    try {
      setProcessingPayment(true);

      if (!currentCashRegister) {
        showNotification('error', 'Aucune caisse disponible');
        return;
      }

      if (cart.length === 0) {
        showNotification('error', 'Le panier est vide');
        return;
      }

      const paymentData = {
        payment_method_id: method.id,
        amount: paymentAmount,
        transaction_reference: method.requires_reference ? reference : undefined
      };

      const sale = await cashierService.processSale({
        cart,
        customerId: selectedCustomer?.id || null,
        payments: [paymentData],
        cash_register_id: currentCashRegister.id,
        cash_session_id: currentSessionId
      });

      showNotification('success', `Vente ${sale.ticket_number} enregistrée avec succès!`);
      
      clearCart();
      setIsPaymentMethodsModalOpen(false);

    } catch (error: any) {
      console.error('Erreur traitement paiement:', error);
      showNotification('error', error.message || 'Erreur lors du traitement du paiement');
    } finally {
      setProcessingPayment(false);
    }
  };

  // Raccourcis clavier
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'f') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
      
      if (event.key === 'F2') {
        event.preventDefault();
        setIsBarcodeModalOpen(true);
        setTimeout(() => barcodeInputRef.current?.focus(), 100);
      }
      
      if (event.key === 'F3' && cart.length > 0) {
        event.preventDefault();
        setIsPaymentMethodsModalOpen(true);
      }

      if (event.key === 'F8') {
        event.preventDefault();
        setIsClosureModalOpen(true);
      }
      
      if (event.key === 'Escape') {
        setIsPaymentMethodsModalOpen(false);
        setIsCustomerModalOpen(false);
        setIsBarcodeModalOpen(false);
        setIsClosureModalOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [cart.length]);

  // Filtrage produits
  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           product.variants?.some(v => v.barcode.includes(searchTerm));
      
      const matchesCategory = activeCategory === 'Tous' || product.category?.name === activeCategory;
      
      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, activeCategory]);

  // Interface pour les détails de paiement
  interface PaymentMethodDetails {
    icon: React.ComponentType<any>;
    title: string;
    instructions: string;
    showAmountField: boolean;
    showReferenceField: boolean;
    amountLabel?: string;
    amountHelp?: string;
    referenceLabel?: string;
    referenceHelp?: string;
    buttonText: string;
  }

  // Rendu méthode de paiement
  const renderPaymentMethod = (method: PaymentMethod) => {
    const amount = paymentAmounts[method.id] || '';
    const reference = paymentReferences[method.id] || '';
    const amountValue = parseFloat(amount) || 0;
    const change = cashierService.calculateChange(amountValue, total);

    // Configuration des méthodes de paiement avec typage explicite
    const paymentDetails: { [key: string]: PaymentMethodDetails } = {
      cash: {
        icon: Banknote,
        title: 'Paiement en espèces',
        instructions: 'Le client vous donne le montant en espèces',
        showAmountField: true,
        showReferenceField: false,
        amountLabel: 'Montant reçu',
        amountHelp: 'Entrez le montant donné par le client',
        buttonText: `Payer ${cashierService.formatCurrency(amountValue || total)}`
      },
      wave: {
        icon: Smartphone,
        title: 'Paiement par Wave',
        instructions: 'Demandez la référence de transaction Wave au client',
        showAmountField: false,
        showReferenceField: true,
        referenceLabel: 'Référence Wave',
        referenceHelp: 'Numéro de transaction reçu par SMS (ex: WV-789123)',
        buttonText: `Confirmer paiement ${cashierService.formatCurrency(total)}`
      },
      orange_money: {
        icon: Smartphone,
        title: 'Paiement par Orange Money',
        instructions: 'Demandez la référence de transaction Orange Money au client',
        showAmountField: false,
        showReferenceField: true,
        referenceLabel: 'Référence Orange Money',
        referenceHelp: 'Numéro de transaction reçu par SMS (ex: OM-456789)',
        buttonText: `Confirmer paiement ${cashierService.formatCurrency(total)}`
      },
      mtn_money: {
        icon: Smartphone,
        title: 'Paiement par MTN Money',
        instructions: 'Demandez la référence de transaction MTN Money au client',
        showAmountField: false,
        showReferenceField: true,
        referenceLabel: 'Référence MTN Money',
        referenceHelp: 'Numéro de transaction reçu par SMS (ex: MM-321654)',
        buttonText: `Confirmer paiement ${cashierService.formatCurrency(total)}`
      },
      moov_money: {
        icon: Smartphone,
        title: 'Paiement par Moov Money',
        instructions: 'Demandez la référence de transaction Moov Money au client',
        showAmountField: false,
        showReferenceField: true,
        referenceLabel: 'Référence Moov Money',
        referenceHelp: 'Numéro de transaction reçu par SMS (ex: MV-987321)',
        buttonText: `Confirmer paiement ${cashierService.formatCurrency(total)}`
      },
      card: {
        icon: CreditCard,
        title: 'Paiement par carte',
        instructions: 'Entrez le numéro d\'autorisation de la transaction',
        showAmountField: false,
        showReferenceField: true,
        referenceLabel: 'Numéro d\'autorisation',
        referenceHelp: 'Code d\'autorisation de la transaction carte',
        buttonText: `Confirmer paiement ${cashierService.formatCurrency(total)}`
      },
      bank_transfer: {
        icon: Receipt,
        title: 'Virement bancaire',
        instructions: 'Entrez la référence du virement',
        showAmountField: false,
        showReferenceField: true,
        referenceLabel: 'Référence virement',
        referenceHelp: 'Numéro de référence du virement bancaire',
        buttonText: `Confirmer paiement ${cashierService.formatCurrency(total)}`
      }
    };

    // Récupération sécurisée des détails avec fallback
    const methodDetails = paymentDetails[method.code] || paymentDetails.card;
    const IconComponent = methodDetails.icon;

    return (
      <div key={method.id} className="border border-gray-200 rounded-lg p-4 bg-white shadow-sm">
        {/* En-tête */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <IconComponent size={20} className="text-gray-600" />
            <span className="font-medium text-gray-900">{method.name}</span>
          </div>
          {method.fee_percentage > 0 && (
            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
              Frais: {method.fee_percentage}%
            </span>
          )}
        </div>

        {/* Instructions */}
        <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-blue-800 font-medium">{methodDetails.title}</p>
          <p className="text-xs text-blue-600 mt-1">{methodDetails.instructions}</p>
          <p className="text-sm text-blue-800 font-semibold mt-2">
            Montant à payer: {cashierService.formatCurrency(total)}
          </p>
        </div>

        {/* Champs de formulaire */}
        <div className="space-y-3">
          {/* CHAMP MONTANT - UNIQUEMENT pour ESPÈCES */}
          {methodDetails.showAmountField && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {methodDetails.amountLabel}
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => handleAmountChange(method.id, e.target.value)}
                placeholder="0.00"
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                step="0.01"
                min="0"
              />
              {methodDetails.amountHelp && (
                <p className="text-xs text-gray-500 mt-1">{methodDetails.amountHelp}</p>
              )}
            </div>
          )}

          {/* CHAMP RÉFÉRENCE - pour tous les paiements ÉLECTRONIQUES */}
          {methodDetails.showReferenceField && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {methodDetails.referenceLabel}
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => handleReferenceChange(method.id, e.target.value)}
                placeholder={methodDetails.referenceHelp}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">{methodDetails.referenceHelp}</p>
            </div>
          )}
        </div>

        {/* AFFICHAGE MONNAIE - UNIQUEMENT pour ESPÈCES */}
        {method.code === 'cash' && amountValue > 0 && (
          <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-md">
            <div className="flex justify-between items-center">
              <div>
                <span className="text-green-800 font-medium">Monnaie à rendre:</span>
                <p className="text-xs text-green-600">Montant à remettre au client</p>
              </div>
              <span className="font-bold text-lg text-green-900">
                {cashierService.formatCurrency(change)}
              </span>
            </div>
          </div>
        )}

        {/* RÉSUMÉ RÉFÉRENCE - pour paiements électroniques */}
        {method.code !== 'cash' && reference && (
          <div className="mt-3 p-3 bg-gray-50 rounded-md border">
            <div className="flex justify-between text-sm">
              <span className="text-gray-700">Référence saisie:</span>
              <span className="font-mono text-gray-900 bg-white px-2 py-1 rounded border">
                {reference}
              </span>
            </div>
          </div>
        )}

        {/* BOUTON DE VALIDATION */}
        <button
          onClick={() => processPayment(method)}
          disabled={processingPayment || 
                   (method.code === 'cash' && amountValue < total) ||
                   (method.code !== 'cash' && !reference.trim())}
          className={`w-full mt-4 py-3 px-4 rounded-md font-medium transition-colors flex items-center justify-center ${
            processingPayment || 
            (method.code === 'cash' && amountValue < total) ||
            (method.code !== 'cash' && !reference.trim())
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-green-600 text-white hover:bg-green-700 shadow-sm'
          }`}
        >
          {processingPayment ? (
            <>
              <Loader className="animate-spin mr-2" size={16} />
              Traitement en cours...
            </>
          ) : (
            <>
              <CreditCard size={16} className="mr-2" />
              {methodDetails.buttonText}
            </>
          )}
        </button>

        {/* MESSAGES D'ERREUR */}
        {method.code === 'cash' && amountValue < total && amountValue > 0 && (
          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-md">
            <p className="text-red-700 text-sm text-center">
              ❌ Montant insuffisant. Total: {cashierService.formatCurrency(total)}
            </p>
          </div>
        )}

        {method.code !== 'cash' && !reference.trim() && (
          <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-yellow-700 text-sm text-center">
              ⚠️ Veuillez saisir la référence de transaction
            </p>
          </div>
        )}
      </div>
    );
  };

  // Composant pour la modal de clôture
  const ClosureModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        <div className="flex justify-between items-center p-6 border-b">
          <h3 className="text-xl font-semibold">Clôture de Caisse</h3>
          <button
            onClick={() => setIsClosureModalOpen(false)}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={24} />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {/* Récapitulatif Journalier */}
          {dailySummary && (
            <div className="mb-6">
              <h4 className="text-lg font-semibold mb-4 flex items-center">
                <Clock className="mr-2" size={20} />
                Récapitulatif Journalier
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <div className="text-2xl font-bold text-blue-900">{dailySummary.totalTransactions}</div>
                  <div className="text-sm text-blue-600">Nombre de ventes</div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <div className="text-2xl font-bold text-green-900">
                    {cashierService.formatCurrency(dailySummary.totalRevenue)}
                  </div>
                  <div className="text-sm text-green-600">Chiffre d'Affaires</div>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                  <div className="text-2xl font-bold text-yellow-900">
                    {cashierService.formatCurrency(dailySummary.averageTicket)}
                  </div>
                  <div className="text-sm text-yellow-600">Ticket Moyen</div>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                  <div className="text-2xl font-bold text-purple-900">
                    {cashierService.formatCurrency(dailySummary.cashAmount)}
                  </div>
                  <div className="text-sm text-purple-600">Encaissements Espèces</div>
                </div>
              </div>
            </div>
          )}

          {/* Retrait de caisse avant clôture */}
          <div className="mb-6 p-4 border border-gray-200 rounded-lg">
            <h4 className="text-lg font-semibold mb-3 flex items-center">
              <DollarSign className="mr-2" size={20} />
              Retrait de Caisse
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Montant du retrait
                </label>
                <input
                  type="number"
                  value={withdrawalAmount}
                  onChange={(e) => setWithdrawalAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Motif du retrait
                </label>
                <input
                  type="text"
                  value={withdrawalReason}
                  onChange={(e) => setWithdrawalReason(e.target.value)}
                  placeholder="Fond de caisse, dépense..."
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={handleCashWithdrawal}
                  disabled={!withdrawalAmount || parseFloat(withdrawalAmount) <= 0}
                  className="w-full py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                >
                  Effectuer le retrait
                </button>
              </div>
            </div>
          </div>

          {/* Billetage pour clôture */}
          <div className="mb-6">
            <h4 className="text-lg font-semibold mb-4 flex items-center">
              <Banknote className="mr-2" size={20} />
              Décompte des Espèces
            </h4>
            
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-4">
              {Object.entries({
                '10000': '10,000',
                '5000': '5,000', 
                '2000': '2,000',
                '1000': '1,000',
                '500': '500',
                '200': '200',
                '100': '100',
                '50': '50',
                '25': '25',
                '10': '10',
                '5': '5'
              }).map(([denomination, label]) => (
                <div key={denomination} className="border rounded-lg p-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {label} FCFA
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={cashClosureData.cashCount[denomination]}
                    onChange={(e) => setCashClosureData(prev => ({
                      ...prev,
                      cashCount: {
                        ...prev.cashCount,
                        [denomination]: parseInt(e.target.value) || 0
                      }
                    }))}
                    className="w-full p-2 border border-gray-300 rounded-md text-center focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <div className="text-xs text-gray-500 mt-1 text-center">
                    = {cashierService.formatCurrency(parseInt(denomination) * cashClosureData.cashCount[denomination])}
                  </div>
                </div>
              ))}
            </div>

            {/* Total et écart */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
              <div>
                <span className="font-semibold">Total compté:</span>
                <div className="text-xl text-green-600 font-bold">
                  {cashierService.formatCurrency(cashClosureData.totalCash)}
                </div>
              </div>
              <div>
                <span className="font-semibold">Théorique:</span>
                <div className="text-xl text-blue-600 font-bold">
                  {dailySummary ? cashierService.formatCurrency(dailySummary.cashAmount) : '0 FCFA'}
                </div>
              </div>
              <div>
                <span className="font-semibold">Écart:</span>
                <div className={`text-xl font-bold ${
                  cashClosureData.discrepancies === 0 ? 'text-green-600' :
                  cashClosureData.discrepancies > 0 ? 'text-orange-600' : 'text-red-600'
                }`}>
                  {cashierService.formatCurrency(cashClosureData.discrepancies)}
                </div>
              </div>
            </div>
          </div>

          {/* Commentaires */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Commentaires (écarts, observations...)
            </label>
            <textarea
              value={cashClosureData.comments}
              onChange={(e) => setCashClosureData(prev => ({
                ...prev,
                comments: e.target.value
              }))}
              rows={3}
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Notes sur la clôture..."
            />
          </div>

          {/* Bouton de finalisation */}
          <div className="flex justify-end space-x-3">
            <button
              onClick={() => setIsClosureModalOpen(false)}
              className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleFinalClosure}
              disabled={!dailySummary || processingClosure}
              className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center"
            >
              {processingClosure ? (
                <>
                  <Loader className="animate-spin mr-2" size={16} />
                  Traitement...
                </>
              ) : (
                <>
                  <Archive className="mr-2" size={18} />
                  Finaliser la Clôture
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Rendu des boutons d'en-tête
  const renderHeaderButtons = () => (
    <div className="flex items-center space-x-3">
      {/* Bouton de clôture de caisse */}
      <button
        onClick={() => setIsClosureModalOpen(true)}
        className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors flex items-center"
        title="Clôture de caisse (F8)"
      >
        <Calculator size={18} className="mr-2" />
        Clôture
      </button>

      <button
        onClick={handleReload}
        className="p-2 text-gray-500 hover:text-gray-700 transition-colors"
        title="Recharger les données"
      >
        <RefreshCw size={18} />
      </button>
      
      <div className="text-sm text-gray-600">
        Connecté en tant que Employé #{currentEmployeeId}
      </div>
    </div>
  );

  // Rendu principal
  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* En-tête */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
                <ShoppingCart className="h-8 w-8 text-blue-600 mr-3" />
                <h1 className="text-xl font-bold text-gray-900">Caisse en ligne</h1>
              </div>
              
              <div className="hidden md:flex items-center space-x-2 text-sm text-gray-600">
                <Store size={16} />
                <span>Caisse: {currentCashRegister?.name || 'Non définie'}</span>
              </div>
            </div>

            {renderHeaderButtons()}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Colonne gauche - Produits */}
          <div className="lg:col-span-2">
            {/* Barre de recherche et filtres */}
            <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Rechercher un produit (nom, SKU, code-barres)... Ctrl+F"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                <button
                  onClick={() => setIsBarcodeModalOpen(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
                >
                  <Scan size={18} className="mr-2" />
                  Scanner
                </button>
              </div>

              {/* Filtres par catégorie */}
              <div className="flex flex-wrap gap-2 mt-4">
                {categories.map(category => (
                  <button
                    key={category}
                    onClick={() => setActiveCategory(category)}
                    className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                      activeCategory === category
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            {/* Grille des produits */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredProducts.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={addToCart}
                />
              ))}
            </div>

            {filteredProducts.length === 0 && (
              <div className="text-center py-12">
                <Package className="mx-auto text-gray-400 mb-4" size={48} />
                <p className="text-gray-500 text-lg">
                  {searchTerm ? 'Aucun produit trouvé' : 'Aucun produit disponible'}
                </p>
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="mt-2 text-blue-600 hover:text-blue-700"
                  >
                    Réinitialiser la recherche
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Colonne droite - Panier */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm sticky top-6">
              {/* En-tête du panier */}
              <div className="p-4 border-b">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Panier ({totalItems})
                  </h2>
                  {cart.length > 0 && (
                    <button
                      onClick={clearCart}
                      className="text-red-500 hover:text-red-700 transition-colors text-sm flex items-center"
                    >
                      <Trash2 size={16} className="mr-1" />
                      Vider
                    </button>
                  )}
                </div>

                {/* Client sélectionné */}
                <div className="mt-3">
                  <button
                    onClick={() => setIsCustomerModalOpen(true)}
                    className="w-full p-2 border border-gray-300 rounded-lg hover:border-blue-500 transition-colors flex items-center justify-between"
                  >
                    <div className="flex items-center">
                      <User size={16} className="mr-2 text-gray-500" />
                      <span className="text-sm">
                        {selectedCustomer 
                          ? `${selectedCustomer.user.first_name} ${selectedCustomer.user.last_name}`
                          : 'Sélectionner un client...'
                        }
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Liste des articles */}
              <div className="p-4 max-h-96 overflow-y-auto">
                {cart.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <ShoppingCart className="mx-auto mb-3 text-gray-400" size={32} />
                    <p>Panier vide</p>
                    <p className="text-sm mt-1">Ajoutez des produits pour commencer</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cart.map(item => (
                      <CartItemComponent
                        key={item.id}
                        item={item}
                        onUpdateQuantity={updateQuantity}
                        onRemove={removeFromCart}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Total et paiement */}
              {cart.length > 0 && (
                <div className="p-4 border-t bg-gray-50">
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Sous-total:</span>
                      <span className="font-medium">{cashierService.formatCurrency(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">TVA (20%):</span>
                      <span className="font-medium">{cashierService.formatCurrency(taxAmount)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-semibold border-t pt-2">
                      <span className="text-gray-900">Total:</span>
                      <span className="text-green-600">{cashierService.formatCurrency(total)}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setIsPaymentMethodsModalOpen(true)}
                    disabled={cart.length === 0}
                    className="w-full py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold flex items-center justify-center disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                    <CreditCard size={18} className="mr-2" />
                    Procéder au paiement (F3)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal de scan code-barres */}
      {isBarcodeModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Scanner un code-barres</h3>
              <button
                onClick={() => setIsBarcodeModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="relative">
                <Barcode className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <input
                  ref={barcodeInputRef}
                  type="text"
                  placeholder="Entrez ou scannez le code-barres... F2"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAutoScan(barcodeInput)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  autoFocus
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => handleAutoScan(barcodeInput)}
                  disabled={scanning || !barcodeInput.trim()}
                  className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {scanning ? (
                    <>
                      <Loader className="animate-spin mr-2" size={16} />
                      Scan...
                    </>
                  ) : (
                    <>
                      <Scan size={16} className="mr-2" />
                      Scanner
                    </>
                  )}
                </button>
                
                <button
                  onClick={() => setIsBarcodeModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de sélection du client */}
      {isCustomerModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Sélectionner un client</h3>
              <button
                onClick={() => setIsCustomerModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Rechercher un client..."
                  onChange={(e) => searchCustomers(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  autoFocus
                />
              </div>

              <div className="max-h-60 overflow-y-auto">
                {customers.map(customer => (
                  <button
                    key={customer.id}
                    onClick={() => selectCustomer(customer)}
                    className="w-full p-3 text-left hover:bg-gray-50 rounded-lg border-b last:border-b-0"
                  >
                    <div className="font-medium">{customer.user.first_name} {customer.user.last_name}</div>
                    <div className="text-sm text-gray-500">{customer.user.email}</div>
                    <div className="text-sm text-gray-500">{customer.user.phone}</div>
                  </button>
                ))}
                
                {customers.length === 0 && (
                  <div className="text-center py-4 text-gray-500">
                    <User className="mx-auto mb-2 text-gray-400" size={24} />
                    <p>Aucun client trouvé</p>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  setSelectedCustomer(null);
                  setIsCustomerModalOpen(false);
                  showNotification('info', 'Aucun client sélectionné');
                }}
                className="w-full py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Aucun client
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal des méthodes de paiement */}
      {isPaymentMethodsModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b">
              <h3 className="text-xl font-semibold">Méthodes de paiement</h3>
              <button
                onClick={() => setIsPaymentMethodsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paymentMethods.map(method => renderPaymentMethod(method))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de clôture de caisse */}
      {isClosureModalOpen && <ClosureModal />}

      {/* Notification */}
      {notification && (
        <Notification
          type={notification.type}
          message={notification.message}
          onClose={() => setNotification(null)}
        />
      )}
    </div>
  );
};

export default Cashier;