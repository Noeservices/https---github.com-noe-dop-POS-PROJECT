import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, Plus, Filter, Edit, Trash2, Package, 
  Tag, BarChart3, AlertTriangle, Eye, Download,
  RefreshCw, Image, X, ChevronDown, ChevronUp
} from 'lucide-react';
import productService from '../services/productService';
import { 
  Product, 
  ProductCategory, 
  ProductBrand, 
  ProductStats, 
  ProductFilter,
  ProductFormData,
  Supplier
} from '../types/product';

// Composant Modal pour créer/modifier un produit
interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (productData: ProductFormData) => Promise<void>;
  product?: Product | null;
  categories: ProductCategory[];
  brands: ProductBrand[];
  suppliers: Supplier[];
}

const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  onClose,
  onSave,
  product,
  categories,
  brands,
  suppliers
}) => {
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    description: '',
    category_id: 0,
    supplier_id: 0,
    brand_id: 0,
    cost_price: 0,
    base_price: 0,
    compare_at_price: 0,
    qt_item: 0,
    jour_ecart: 0,
    status: 'draft',
    photo: undefined
  });
  const [loading, setLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Nettoyage des URLs blob
  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  useEffect(() => {
    if (product && isOpen) {
      setFormData({
        name: product.name,
        description: product.description || '',
        category_id: product.category?.id || 0,
        supplier_id: product.supplier?.id || 0,
        brand_id: product.brand?.id || 0,
        cost_price: product.cost_price || 0,
        base_price: product.base_price || 0,
        compare_at_price: product.compare_at_price || 0,
        qt_item: product.qt_item || 0,
        jour_ecart: product.jour_ecart || 0,
        status: product.status || 'draft',
        photo: undefined
      });
      setImagePreview(product.photo || null);
    } else if (isOpen) {
      setFormData({
        name: '',
        description: '',
        category_id: categories[0]?.id || 0,
        supplier_id: suppliers[0]?.id || 0,
        brand_id: 0,
        cost_price: 0,
        base_price: 0,
        compare_at_price: 0,
        qt_item: 0,
        jour_ecart: 0,
        status: 'draft',
        photo: undefined
      });
      setImagePreview(null);
    }
  }, [product, categories, brands, suppliers, isOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    let processedValue: any = value;
    
    if (name.includes('_price') || name.includes('_item') || name.includes('_ecart')) {
      processedValue = value === '' ? 0 : parseFloat(value) || 0;
    } else if (name === 'category_id' || name === 'supplier_id' || name === 'brand_id') {
      processedValue = value === '' ? 0 : parseInt(value) || 0;
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: processedValue
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Vérification de la taille du fichier (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        alert('La taille du fichier ne doit pas dépasser 5MB');
        return;
      }
      
      // Vérification du type de fichier
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        alert('Format de fichier non supporté. Utilisez JPG, PNG, GIF ou WebP.');
        return;
      }

      setFormData(prev => ({ ...prev, photo: file }));
      
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.onerror = () => {
        console.error('Erreur lors de la lecture du fichier');
        alert('Erreur lors de la lecture du fichier image');
      };
      reader.readAsDataURL(file);
    }
  };

  // Fonction pour supprimer la photo
  const handleRemovePhoto = () => {
    setFormData(prev => ({ ...prev, photo: null }));
    setImagePreview(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    const errors: string[] = [];
    
    if (!formData.name.trim()) {
      errors.push('Le nom du produit est requis');
    }
    
    if (formData.category_id === 0) {
      errors.push('Veuillez sélectionner une catégorie');
    }
    
    if (formData.supplier_id === 0) {
      errors.push('Veuillez sélectionner un fournisseur');
    }
    
    if (formData.cost_price <= 0) {
      errors.push('Le prix de revient doit être supérieur à 0');
    }
    
    if (formData.base_price <= 0) {
      errors.push('Le prix de vente doit être supérieur à 0');
    }
    
    if (formData.base_price < formData.cost_price) {
      errors.push('Le prix de vente doit être supérieur au prix de revient');
    }
    
    if (errors.length > 0) {
      alert(errors.join('\n'));
      return;
    }

    setLoading(true);
    try {
      await onSave(formData);
      onClose();
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      alert('Erreur lors de la sauvegarde du produit');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fadeIn">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-slideUp">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold">
            {product ? 'Modifier le produit' : 'Nouveau produit'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors duration-200"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Photo du produit */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Photo du produit
            </label>
            <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
              <div className="relative w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center flex-shrink-0">
                {imagePreview ? (
                  <>
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-20 h-20 rounded-lg object-cover"
                    />
                    {product?.photo && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                        title="Supprimer la photo"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </>
                ) : (
                  <Image className="w-8 h-8 text-gray-400" />
                )}
              </div>
              <div className="flex-1 w-full">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 transition-colors duration-200"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Formats supportés: JPG, PNG, GIF, WebP. Taille max: 5MB
                </p>
                {formData.photo === null && (
                  <p className="text-xs text-orange-600 mt-1">
                    La photo sera supprimée lors de la sauvegarde
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Nom du produit */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nom du produit *
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              placeholder="Entrez le nom du produit"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              placeholder="Description du produit..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Catégorie */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Catégorie *
              </label>
              <select
                name="category_id"
                value={formData.category_id}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              >
                <option value={0}>Sélectionner une catégorie</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Fournisseur */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fournisseur *
              </label>
              <select
                name="supplier_id"
                value={formData.supplier_id}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              >
                <option value={0}>Sélectionner un fournisseur</option>
                {suppliers.map(supplier => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Marque */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Marque
              </label>
              <select
                name="brand_id"
                value={formData.brand_id}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              >
                <option value={0}>Aucune marque</option>
                {brands.map(brand => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Statut */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Statut
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              >
                <option value="draft">Brouillon</option>
                <option value="active">Actif</option>
                <option value="archived">Archivé</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Prix de revient */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Prix de revient (XOF) *
              </label>
              <input
                type="number"
                name="cost_price"
                value={formData.cost_price}
                onChange={handleInputChange}
                required
                min="0"
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              />
            </div>

            {/* Prix de vente */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Prix de vente (XOF) *
              </label>
              <input
                type="number"
                name="base_price"
                value={formData.base_price}
                onChange={handleInputChange}
                required
                min="0"
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              />
            </div>

            {/* Prix de comparaison */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Prix de comparaison (XOF)
              </label>
              <input
                type="number"
                name="compare_at_price"
                value={formData.compare_at_price}
                onChange={handleInputChange}
                min="0"
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-all duration-200 transform hover:scale-105"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {loading ? 'Sauvegarde...' : (product ? 'Modifier' : 'Créer')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Helper function pour les couleurs des statistiques
const getStatColorClasses = (color: string) => {
  switch (color) {
    case 'blue': return { bg: 'bg-blue-100', text: 'text-blue-600' };
    case 'green': return { bg: 'bg-green-100', text: 'text-green-600' };
    case 'orange': return { bg: 'bg-orange-100', text: 'text-orange-600' };
    case 'purple': return { bg: 'bg-purple-100', text: 'text-purple-600' };
    default: return { bg: 'bg-gray-100', text: 'text-gray-600' };
  }
};

const Products: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [brands, setBrands] = useState<ProductBrand[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [exportLoading, setExportLoading] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  
  // États pour la modale
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  
  const [stats, setStats] = useState<ProductStats>({
    total_products: 0,
    active_products: 0,
    low_stock_products: 0,
    out_of_stock_products: 0,
    average_margin: 0,
    total_inventory_value: 0
  });

  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    brand: 'all',
    status: 'all',
    lowStockOnly: false
  });

  // Chargement des données initiales
  useEffect(() => {
    loadInitialData();
  }, []);

  // Filtrage des produits
  useEffect(() => {
    applyFilters();
  }, [products, filters]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      
      const [productsData, categoriesData, brandsData, suppliersData, statsData] = await Promise.all([
        productService.getAllProducts().catch(error => {
          console.error('Erreur produits:', error);
          return [];
        }),
        productService.getAllCategories().catch(error => {
          console.error('Erreur catégories:', error);
          return [];
        }),
        productService.getAllBrands().catch(error => {
          console.error('Erreur marques:', error);
          return [];
        }),
        productService.getAllSuppliers().catch(error => {
          console.error('Erreur fournisseurs:', error);
          return [];
        }),
        productService.getProductStats().catch(error => {
          console.error('Erreur statistiques:', error);
          return {
            total_products: 0,
            active_products: 0,
            low_stock_products: 0,
            out_of_stock_products: 0,
            average_margin: 0,
            total_inventory_value: 0
          };
        })
      ]);
      
      setProducts(productsData);
      setCategories(categoriesData);
      setBrands(brandsData);
      setSuppliers(suppliersData);
      setStats(statsData);
      
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = products;

    if (filters.search) {
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(filters.search.toLowerCase()) ||
        product.sku?.toLowerCase().includes(filters.search.toLowerCase()) ||
        product.description?.toLowerCase().includes(filters.search.toLowerCase())
      );
    }

    if (filters.category !== 'all') {
      filtered = filtered.filter(product => 
        product.category?.id.toString() === filters.category
      );
    }

    if (filters.brand !== 'all') {
      filtered = filtered.filter(product => 
        product.brand?.id.toString() === filters.brand
      );
    }

    if (filters.status !== 'all') {
      filtered = filtered.filter(product => product.status === filters.status);
    }

    if (filters.lowStockOnly) {
      filtered = filtered.filter(product => {
        const stock = product.stocks?.[0];
        return stock && stock.quantity_available <= stock.min_stock_threshold;
      });
    }

    setFilteredProducts(filtered);
  };

  const handleSearch = useCallback((value: string) => {
    setFilters(prev => ({ ...prev, search: value }));
  }, []);

  const handleCategoryChange = useCallback((categoryId: string) => {
    setFilters(prev => ({ ...prev, category: categoryId }));
  }, []);

  const handleBrandChange = useCallback((brandId: string) => {
    setFilters(prev => ({ ...prev, brand: brandId }));
  }, []);

  const handleStatusChange = useCallback((status: string) => {
    setFilters(prev => ({ ...prev, status }));
  }, []);

  const handleLowStockToggle = useCallback((lowStockOnly: boolean) => {
    setFilters(prev => ({ ...prev, lowStockOnly }));
  }, []);

  // Gestionnaires pour la modale
  const handleCreateProduct = () => {
    setEditingProduct(null);
    setIsModalOpen(true);
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleSaveProduct = async (productData: ProductFormData) => {
    try {
      if (editingProduct) {
        await productService.updateProduct(editingProduct.id, productData);
      } else {
        await productService.createProduct(productData);
      }
      
      await loadInitialData();
      
    } catch (error) {
      console.error('Erreur lors de la sauvegarde du produit:', error);
      throw error;
    }
  };

  const handleRefresh = () => {
    loadInitialData();
  };

  const handleExport = async () => {
    try {
      setExportLoading(true);
      
      const apiFilters: ProductFilter = {};
      if (filters.category !== 'all') apiFilters.category = filters.category;
      if (filters.brand !== 'all') apiFilters.brand = filters.brand;
      if (filters.status !== 'all') apiFilters.status = filters.status;
      if (filters.search) apiFilters.search = filters.search;
      if (filters.lowStockOnly) apiFilters.low_stock = true;

      const blob = await productService.exportProducts(apiFilters);
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `produits_${new Date().toISOString().split('T')[0]}.xlsx`;
      link.style.display = 'none';
      
      document.body.appendChild(link);
      link.click();
      
      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 100);
      
    } catch (error) {
      console.error('Erreur lors de l\'export:', error);
      alert('Erreur lors de l\'export des produits');
    } finally {
      setExportLoading(false);
    }
  };

  const handleDeleteProduct = async (productId: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) {
      try {
        await productService.deleteProduct(productId);
        await loadInitialData();
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        alert('Erreur lors de la suppression du produit');
      }
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'draft': return 'bg-yellow-100 text-yellow-800';
      case 'archived': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Actif';
      case 'draft': return 'Brouillon';
      case 'archived': return 'Archivé';
      default: return status;
    }
  };

  const calculateMargin = (product: Product) => {
    if (product.cost_price && product.cost_price > 0) {
      return ((product.base_price - product.cost_price) / product.cost_price) * 100;
    }
    return 0;
  };

  const getStockStatus = (product: Product) => {
    const stock = product.stocks?.[0];
    
    if (!stock || stock.quantity_available === null || stock.quantity_available === undefined) {
      return { text: 'N/A', color: 'text-gray-600', bgColor: 'bg-gray-100' };
    }
    
    const quantity = stock.quantity_available;
    const minThreshold = stock.min_stock_threshold || 0;
    
    if (quantity === 0) {
      return { text: 'Rupture', color: 'text-red-600', bgColor: 'bg-red-100' };
    } else if (minThreshold > 0 && quantity <= minThreshold) {
      return { text: 'Stock faible', color: 'text-orange-600', bgColor: 'bg-orange-100' };
    } else {
      return { text: 'En stock', color: 'text-green-600', bgColor: 'bg-green-100' };
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XOF'
    }).format(amount);
  };

  const getProductImage = (product: Product) => {
    if (product.photo) {
      return (
        <img 
          src={product.photo} 
          alt={product.name}
          className="h-10 w-10 rounded-lg object-cover"
        />
      );
    }
    return (
      <div className="h-10 w-10 bg-gray-200 rounded-lg flex items-center justify-center">
        <Image className="h-5 w-5 text-gray-400" />
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
        <div className="text-center animate-fadeIn">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg font-medium">Chargement des produits...</p>
          <p className="text-gray-400 text-sm mt-2">Veuillez patienter</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-3 sm:p-4 md:p-6 animate-fadeIn">
      <div className="max-w-7xl mx-auto">
        {/* En-tête */}
        <div className="mb-6 sm:mb-8 animate-slideDown">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                Produits
              </h1>
              <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">
                Gestion des produits, stocks et variantes
              </p>
            </div>
            <div className="flex flex-wrap gap-2 sm:gap-3 w-full lg:w-auto">
              <button
                onClick={handleExport}
                disabled={exportLoading}
                className="flex-1 sm:flex-none bg-green-600 text-white px-3 sm:px-4 py-2 rounded-lg hover:bg-green-700 transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none shadow-sm hover:shadow-md"
              >
                {exportLoading ? (
                  <RefreshCw className="w-4 h-4 mr-1 sm:mr-2 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 mr-1 sm:mr-2" />
                )}
                <span className="text-sm sm:text-base">{exportLoading ? 'Export...' : 'Exporter'}</span>
              </button>
              <button
                onClick={handleRefresh}
                className="flex-1 sm:flex-none bg-gray-600 text-white px-3 sm:px-4 py-2 rounded-lg hover:bg-gray-700 transition-all duration-200 transform hover:scale-105 shadow-sm hover:shadow-md"
              >
                <RefreshCw className="w-4 h-4 mr-1 sm:mr-2" />
                <span className="text-sm sm:text-base">Actualiser</span>
              </button>
              <button 
                onClick={handleCreateProduct}
                className="flex-1 sm:flex-none bg-blue-600 text-white px-3 sm:px-6 py-2 rounded-lg hover:bg-blue-700 transition-all duration-200 transform hover:scale-105 shadow-sm hover:shadow-md"
              >
                <Plus className="w-4 h-4 mr-1 sm:mr-2" />
                <span className="text-sm sm:text-base">Nouveau produit</span>
              </button>
            </div>
          </div>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-6 sm:mb-8 animate-fadeInUp">
          {[
            { icon: Package, label: 'Total produits', value: stats.total_products, color: 'blue' },
            { icon: Tag, label: 'Produits actifs', value: stats.active_products, color: 'green' },
            { icon: AlertTriangle, label: 'Stock faible', value: stats.low_stock_products, color: 'orange' },
            { icon: BarChart3, label: 'Marge moyenne', value: `${stats.average_margin?.toFixed(1) || '0'}%`, color: 'purple' },
          ].map((stat, index) => {
            const colorClasses = getStatColorClasses(stat.color);
            return (
              <div 
                key={stat.label}
                className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300 transform hover:-translate-y-1 p-4 sm:p-6 animate-fadeInUp"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="flex items-center">
                  <div className={`p-2 sm:p-3 rounded-lg ${colorClasses.bg}`}>
                    <stat.icon className={`w-5 h-5 sm:w-6 sm:h-6 ${colorClasses.text}`} />
                  </div>
                  <div className="ml-3 sm:ml-4">
                    <p className="text-xs sm:text-sm font-medium text-gray-600">{stat.label}</p>
                    <p className="text-lg sm:text-2xl font-bold text-gray-900">{stat.value}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Filtres et recherche */}
        <div className="bg-white rounded-xl shadow-sm mb-4 sm:mb-6 p-4 sm:p-6 animate-fadeInUp">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-3 sm:gap-4">
            {/* Recherche */}
            <div className="lg:col-span-2">
              <div className="relative">
                <Search className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Rechercher un produit, SKU..."
                  className="w-full pl-9 sm:pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 text-sm sm:text-base"
                  value={filters.search}
                  onChange={(e) => handleSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Filtre catégorie */}
            <div>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 text-sm sm:text-base"
                value={filters.category}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                <option value="all">Toutes catégories</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id.toString()}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtre marque */}
            <div>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 text-sm sm:text-base"
                value={filters.brand}
                onChange={(e) => handleBrandChange(e.target.value)}
              >
                <option value="all">Toutes marques</option>
                {brands.map(brand => (
                  <option key={brand.id} value={brand.id.toString()}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Filtre statut */}
            <div>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 text-sm sm:text-base"
                value={filters.status}
                onChange={(e) => handleStatusChange(e.target.value)}
              >
                <option value="all">Tous statuts</option>
                <option value="active">Actif</option>
                <option value="draft">Brouillon</option>
                <option value="archived">Archivé</option>
              </select>
            </div>
          </div>

          {/* Filtres avancés */}
          <div className="mt-4">
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className="flex items-center text-sm text-gray-600 hover:text-gray-800 transition-colors duration-200"
            >
              <Filter className="w-4 h-4 mr-2" />
              Filtres avancés
              {showAdvancedFilters ? (
                <ChevronUp className="w-4 h-4 ml-1" />
              ) : (
                <ChevronDown className="w-4 h-4 ml-1" />
              )}
            </button>

            {showAdvancedFilters && (
              <div className="mt-3 p-3 bg-gray-50 rounded-lg animate-slideDown">
                <div className="flex items-center">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 transition duration-200"
                      checked={filters.lowStockOnly}
                      onChange={(e) => handleLowStockToggle(e.target.checked)}
                    />
                    <span className="ml-2 text-sm text-gray-600">Stock faible uniquement</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Résultats */}
          <div className="flex items-center justify-between mt-4">
            <div className="flex items-center text-gray-500">
              <Filter className="w-4 h-4 mr-2" />
              <span className="text-sm">{filteredProducts.length} produits trouvés</span>
            </div>
          </div>
        </div>

        {/* Tableau des produits */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden animate-fadeInUp">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Produit
                  </th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">
                    Catégorie & Marque
                  </th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Prix & Marge
                  </th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">
                    Stock
                  </th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden lg:table-cell">
                    Statut
                  </th>
                  <th className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredProducts.map((product, index) => {
                  const stockStatus = getStockStatus(product);
                  const margin = calculateMargin(product);
                  
                  return (
                    <tr 
                      key={product.id} 
                      className="hover:bg-gray-50 transition-all duration-200 animate-fadeInUp"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {getProductImage(product)}
                          <div className="ml-3">
                            <div className="text-sm font-medium text-gray-900 line-clamp-1">
                              {product.name}
                            </div>
                            <div className="text-xs text-gray-500 font-mono sm:hidden">
                              {product.category?.name || 'N/A'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap hidden sm:table-cell">
                        <div className="text-sm text-gray-900">{product.category?.name || 'N/A'}</div>
                        <div className="text-xs text-gray-500">
                          {product.brand?.name || 'Aucune marque'}
                        </div>
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {formatCurrency(product.base_price || 0)}
                        </div>
                        <div className={`text-xs ${margin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          Marge: {margin.toFixed(1)}%
                        </div>
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap hidden md:table-cell">
                        <div className="text-sm text-gray-900">
                          {product.stocks?.[0]?.quantity_available || 0} unités
                        </div>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${stockStatus.bgColor} ${stockStatus.color}`}>
                          {stockStatus.text}
                        </span>
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap hidden lg:table-cell">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(product.status)}`}>
                          {getStatusText(product.status)}
                        </span>
                      </td>
                      <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-1 sm:space-x-2">
                          <button 
                            className="text-blue-600 hover:text-blue-900 transition-all duration-200 p-1 rounded hover:bg-blue-50 transform hover:scale-110"
                            title="Voir détails"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button 
                            className="text-green-600 hover:text-green-900 transition-all duration-200 p-1 rounded hover:bg-green-50 transform hover:scale-110"
                            title="Modifier"
                            onClick={() => handleEditProduct(product)}
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button 
                            className="text-red-600 hover:text-red-900 transition-all duration-200 p-1 rounded hover:bg-red-50 transform hover:scale-110"
                            onClick={() => handleDeleteProduct(product.id)}
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredProducts.length === 0 && (
            <div className="text-center py-12 animate-fadeIn">
              <Package className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-sm font-medium text-gray-900">Aucun produit trouvé</h3>
              <p className="text-sm text-gray-500 mt-1">
                {products.length === 0 
                  ? "Commencez par ajouter votre premier produit."
                  : "Aucun produit ne correspond à vos critères de recherche."
                }
              </p>
            </div>
          )}
        </div>

        {/* Modale pour créer/modifier un produit */}
        <ProductModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          onSave={handleSaveProduct}
          product={editingProduct}
          categories={categories}
          brands={brands}
          suppliers={suppliers}
        />
      </div>
    </div>
  );
};

export default Products;