import { 
  Product, 
  ProductCategory, 
  ProductBrand, 
  ProductStats, 
  ProductFilter,
  ProductFormData,
  Supplier,
  ProductVariant,
  Stock,
  ProductVariantFormData,
  ImportResult,
  PaginatedResponse
} from '../types/product';
import { api } from './api';

// Interface pour les erreurs Axios
interface ApiError {
  response?: {
    data?: any;
    status?: number;
    statusText?: string;
  };
  message: string;
}

class ProductService {
  // Récupérer tous les produits avec filtres optionnels
  async getAllProducts(filters?: ProductFilter): Promise<Product[]> {
    try {
      console.log('🔄 Chargement des produits depuis l\'API...', filters);
      
      const params: Record<string, any> = {};
      
      // Convertir les filtres pour l'API Django
      if (filters?.search) params.search = filters.search;
      if (filters?.category && filters.category !== 'all') params.category = filters.category;
      if (filters?.brand && filters.brand !== 'all') params.brand = filters.brand;
      if (filters?.status && filters.status !== 'all') params.status = filters.status;
      if (filters?.low_stock) params.low_stock = true;
      if (filters?.page) params.page = filters.page;
      if (filters?.page_size) params.page_size = filters.page_size;
      if (filters?.ordering) params.ordering = filters.ordering;

      const response = await api.getFullResponse<PaginatedResponse<Product>>('/products/', params);
      
      // Vérification de type sécurisée
      if (response?.data?.results) {
        console.log(`✅ ${response.data.count} produits chargés depuis l'API`);
        return response.data.results;
      }
      
      console.error('❌ Format de réponse invalide:', response);
      return [];
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error('❌ Erreur lors du chargement des produits:', err.message);
      throw new Error('Impossible de charger les produits');
    }
  }

  // Récupérer un produit par son ID
  async getProductById(id: number): Promise<Product | null> {
    try {
      console.log(`🔄 Chargement du produit ${id} depuis l'API...`);
      const product = await api.get<Product>(`/products/${id}/`);
      console.log(`✅ Produit ${id} chargé:`, product.name);
      return product;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error(`❌ Erreur lors du chargement du produit ${id}:`, err.message);
      return null;
    }
  }

  // Récupérer toutes les catégories
  async getAllCategories(): Promise<ProductCategory[]> {
    try {
      console.log('🔄 Chargement des catégories depuis l\'API...');
      const categories = await api.get<ProductCategory[]>('/categories/');
      console.log(`✅ ${categories.length} catégories chargées`);
      return categories;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error('❌ Erreur lors du chargement des catégories:', err.message);
      return [];
    }
  }

  // Récupérer toutes les marques
  async getAllBrands(): Promise<ProductBrand[]> {
    try {
      console.log('🔄 Chargement des marques depuis l\'API...');
      const brands = await api.get<ProductBrand[]>('/product-brands/');
      console.log(`✅ ${brands.length} marques chargées`);
      return brands;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error('❌ Erreur lors du chargement des marques:', err.message);
      return [];
    }
  }

  // Récupérer tous les fournisseurs
  async getAllSuppliers(): Promise<Supplier[]> {
    try {
      console.log('🔄 Chargement des fournisseurs depuis l\'API...');
      const suppliers = await api.get<Supplier[]>('/suppliers/');
      console.log(`✅ ${suppliers.length} fournisseurs chargés`);
      return suppliers;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error('❌ Erreur lors du chargement des fournisseurs:', err.message);
      return [];
    }
  }

  // Récupérer les statistiques des produits
  async getProductStats(): Promise<ProductStats> {
    try {
      console.log('🔄 Chargement des statistiques depuis l\'API...');
      
      // Essayer d'abord l'endpoint analytics, sinon calculer localement
      try {
        const stats = await api.get<ProductStats>('/analytics/');
        console.log('✅ Statistiques chargées depuis analytics:', stats);
        return stats;
      } catch (analyticsError) {
        // CORRECTION : Gestion du type unknown
        const err = analyticsError as ApiError;
        console.log('ℹ️ Endpoint analytics non disponible, calcul local...', err.message);
        
        // Calculer les stats localement à partir des produits
        const products = await this.getAllProducts();
        const total_products = products.length;
        const active_products = products.filter(p => p.status === 'active').length;
        
        const low_stock_products = products.filter(p => {
          const stock = p.stocks?.[0];
          return stock && stock.quantity_available <= stock.min_stock_threshold;
        }).length;
        
        const out_of_stock_products = products.filter(p => {
          const stock = p.stocks?.[0];
          return stock && stock.quantity_available === 0;
        }).length;
        
        const total_margin = products.reduce((sum, p) => {
          if (p.cost_price && p.cost_price > 0 && p.base_price) {
            return sum + ((p.base_price - p.cost_price) / p.cost_price) * 100;
          }
          return sum;
        }, 0);
        
        const average_margin = total_products > 0 ? total_margin / total_products : 0;
        
        const total_inventory_value = products.reduce((sum, p) => {
          const stock = p.stocks?.[0];
          const quantity = stock?.quantity_available || 0;
          return sum + ((p.cost_price || 0) * quantity);
        }, 0);

        const localStats: ProductStats = {
          total_products,
          active_products,
          low_stock_products,
          out_of_stock_products,
          average_margin,
          total_inventory_value
        };
        
        console.log('✅ Statistiques calculées localement:', localStats);
        return localStats;
      }
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error('❌ Erreur lors du chargement des statistiques:', err.message);
      
      return {
        total_products: 0,
        active_products: 0,
        low_stock_products: 0,
        out_of_stock_products: 0,
        average_margin: 0,
        total_inventory_value: 0
      };
    }
  }

  // Créer un nouveau produit
  async createProduct(productData: ProductFormData): Promise<Product> {
    try {
      console.log('🔄 Création d\'un nouveau produit...', productData);
      
      const data: Record<string, any> = {
        name: productData.name,
        description: productData.description || '',
        category: productData.category_id,
        supplier: productData.supplier_id,
        cost_price: productData.cost_price,
        base_price: productData.base_price,
        status: productData.status || 'draft'
      };

      // Gérer la marque - si brand_id est 0, ne pas l'envoyer
      if (productData.brand_id && productData.brand_id > 0) {
        data.brand = productData.brand_id;
      }

      // Ajouter les champs optionnels seulement s'ils ont une valeur
      if (productData.compare_at_price) data.compare_at_price = productData.compare_at_price;
      if (productData.qt_item) data.qt_item = productData.qt_item;
      if (productData.jour_ecart) data.jour_ecart = productData.jour_ecart;

      // Si une photo est fournie, utiliser FormData
      if (productData.photo instanceof File) {
        const formData = new FormData();
        
        Object.keys(data).forEach(key => {
          if (data[key] !== undefined && data[key] !== null && data[key] !== '') {
            formData.append(key, data[key].toString());
          }
        });
        
        formData.append('photo', productData.photo);
        
        console.log('📤 Envoi avec FormData');
        const product = await api.post<Product>('/products/', formData);
        console.log('✅ Produit créé avec succès:', product);
        return product;
      } else {
        console.log('📤 Envoi avec JSON');
        const product = await api.post<Product>('/products/', data);
        console.log('✅ Produit créé avec succès:', product);
        return product;
      }
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error('❌ Erreur lors de la création du produit:', err.message);
      throw new Error('Impossible de créer le produit');
    }
  }

  // Mettre à jour un produit
  async updateProduct(productId: number, productData: Partial<ProductFormData>): Promise<Product> {
    try {
      console.log(`🔄 Mise à jour du produit ${productId}...`, productData);
      
      const data: Record<string, any> = {};
      
      if (productData.name) data.name = productData.name;
      if (productData.description !== undefined) data.description = productData.description;
      if (productData.category_id) data.category = productData.category_id;
      if (productData.supplier_id) data.supplier = productData.supplier_id;
      if (productData.cost_price !== undefined) data.cost_price = productData.cost_price;
      if (productData.base_price !== undefined) data.base_price = productData.base_price;
      
      if (productData.brand_id !== undefined) {
        if (productData.brand_id > 0) {
          data.brand = productData.brand_id;
        } else {
          data.brand = null;
        }
      }
      
      if (productData.compare_at_price !== undefined) data.compare_at_price = productData.compare_at_price;
      if (productData.qt_item !== undefined) data.qt_item = productData.qt_item;
      if (productData.jour_ecart !== undefined) data.jour_ecart = productData.jour_ecart;
      if (productData.status) data.status = productData.status;

      // Gestion améliorée de la photo
      if (productData.photo !== undefined) {
        const formData = new FormData();
        
        // Ajouter tous les champs au FormData
        Object.keys(data).forEach(key => {
          if (data[key] !== undefined && data[key] !== null && data[key] !== '') {
            formData.append(key, data[key].toString());
          }
        });
        
        // Gérer la photo selon son type
        if (productData.photo instanceof File) {
          formData.append('photo', productData.photo);
        } else if (productData.photo === null) {
          // Pour supprimer la photo existante
          formData.append('photo', '');
        }
        
        console.log('📤 Envoi mise à jour avec FormData');
        const product = await api.patch<Product>(`/products/${productId}/`, formData);
        console.log('✅ Produit mis à jour avec succès:', product);
        return product;
      } else {
        // Pas de modification de photo, envoyer en JSON normal
        console.log('📤 Envoi mise à jour avec JSON');
        const product = await api.patch<Product>(`/products/${productId}/`, data);
        console.log('✅ Produit mis à jour avec succès:', product);
        return product;
      }
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error(`❌ Erreur lors de la mise à jour du produit ${productId}:`, err.message);
      
      // Log détaillé de l'erreur
      if (err.response) {
        console.error('📋 Détails de l\'erreur serveur:', err.response.data);
      }
      
      throw new Error('Impossible de mettre à jour le produit');
    }
  }

  // Supprimer un produit
  async deleteProduct(productId: number): Promise<void> {
    try {
      console.log(`🔄 Suppression du produit ${productId}...`);
      await api.delete(`/products/${productId}/`);
      console.log(`✅ Produit ${productId} supprimé avec succès`);
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error(`❌ Erreur lors de la suppression du produit ${productId}:`, err.message);
      throw new Error('Impossible de supprimer le produit');
    }
  }

  // Exporter les produits
  async exportProducts(filters?: ProductFilter): Promise<Blob> {
    try {
      console.log('🔄 Export des produits...', filters);
      
      const params: Record<string, any> = {};
      if (filters?.search) params.search = filters.search;
      if (filters?.category && filters.category !== 'all') params.category = filters.category;
      if (filters?.brand && filters.brand !== 'all') params.brand = filters.brand;
      if (filters?.status && filters.status !== 'all') params.status = filters.status;
      if (filters?.low_stock) params.low_stock = true;

      try {
        const response = await api.getFullResponse<Blob>('/exports/products/', {
          params,
          responseType: 'blob'
        });
        
        console.log('✅ Export terminé, fichier généré');
        return response.data;
      } catch (exportError) {
        // CORRECTION : Gestion du type unknown
        const err = exportError as ApiError;
        console.log('ℹ️ Endpoint export non disponible, utilisation de la méthode alternative', err.message);
        const products = await this.getAllProducts(filters);
        const blob = new Blob([JSON.stringify(products, null, 2)], { type: 'application/json' });
        return blob;
      }
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error('❌ Erreur lors de l\'export des produits:', err.message);
      throw new Error('Impossible d\'exporter les produits');
    }
  }

  // Importer des produits
  async importProducts(file: File): Promise<ImportResult> {
    try {
      console.log('🔄 Import des produits...');
      
      const formData = new FormData();
      formData.append('file', file);

      const result = await api.post<ImportResult>('/imports/products/', formData);
      
      console.log('✅ Import terminé:', result);
      return result;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error('❌ Erreur lors de l\'import des produits:', err.message);
      throw new Error('Impossible d\'importer les produits');
    }
  }

  // Rechercher des produits
  async searchProducts(query: string): Promise<Product[]> {
    try {
      console.log(`🔍 Recherche de produits: "${query}"`);
      const products = await api.get<Product[]>('/products/', { search: query });
      console.log(`✅ ${products.length} produits trouvés pour "${query}"`);
      return products;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error('❌ Erreur lors de la recherche des produits:', err.message);
      throw new Error('Impossible de rechercher les produits');
    }
  }

  // Récupérer les produits en rupture de stock
  async getOutOfStockProducts(): Promise<Product[]> {
    try {
      console.log('🔄 Chargement des produits en rupture de stock...');
      const products = await this.getAllProducts({ low_stock: true });
      const outOfStockProducts = products.filter(product => {
        const stock = product.stocks?.[0];
        return stock && stock.quantity_available === 0;
      });
      console.log(`✅ ${outOfStockProducts.length} produits en rupture de stock`);
      return outOfStockProducts;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error('❌ Erreur lors du chargement des produits en rupture:', err.message);
      throw new Error('Impossible de charger les produits en rupture de stock');
    }
  }

  // Récupérer les produits à stock faible
  async getLowStockProducts(): Promise<Product[]> {
    try {
      console.log('🔄 Chargement des produits à stock faible...');
      const products = await this.getAllProducts({ low_stock: true });
      console.log(`✅ ${products.length} produits à stock faible`);
      return products;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error('❌ Erreur lors du chargement des produits à stock faible:', err.message);
      throw new Error('Impossible de charger les produits à stock faible');
    }
  }

  // Ajuster le stock d'un produit
  async adjustStock(productId: number, quantity: number, movementType: 'inbound' | 'outbound' | 'adjustment', notes?: string): Promise<Stock> {
    try {
      console.log(`🔄 Ajustement du stock pour le produit ${productId}:`, { quantity, movementType, notes });
      
      const stock = await api.post<Stock>(`/products/${productId}/adjust-stock/`, {
        quantity,
        movement_type: movementType,
        notes
      });
      
      console.log('✅ Stock ajusté avec succès:', stock);
      return stock;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error(`❌ Erreur lors de l'ajustement du stock pour le produit ${productId}:`, err.message);
      throw new Error('Impossible d\'ajuster le stock');
    }
  }

  // Ajouter une variante à un produit
  async addProductVariant(productId: number, variantData: ProductVariantFormData): Promise<ProductVariant> {
    try {
      console.log(`🔄 Ajout d'une variante au produit ${productId}...`, variantData);
      
      const data: Record<string, any> = {
        product: productId,
        barcode: variantData.barcode,
        name: variantData.name,
        quantity: variantData.quantity,
        cost_price: variantData.cost_price,
        prix_vente: variantData.prix_vente,
        prix_reduction: variantData.prix_reduction,
        weight: variantData.weight,
        selection: variantData.selection
      };

      if (variantData.photo instanceof File) {
        const formData = new FormData();
        Object.keys(data).forEach(key => {
          if (data[key] !== undefined && data[key] !== null) {
            formData.append(key, data[key].toString());
          }
        });
        formData.append('photo', variantData.photo);
        
        const variant = await api.post<ProductVariant>('/product-variants/', formData);
        console.log('✅ Variante ajoutée avec succès:', variant);
        return variant;
      } else {
        const variant = await api.post<ProductVariant>('/product-variants/', data);
        console.log('✅ Variante ajoutée avec succès:', variant);
        return variant;
      }
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error(`❌ Erreur lors de l'ajout de la variante au produit ${productId}:`, err.message);
      throw new Error('Impossible d\'ajouter la variante');
    }
  }

  // Récupérer les variantes d'un produit
  async getProductVariants(productId: number): Promise<ProductVariant[]> {
    try {
      console.log(`🔄 Chargement des variantes du produit ${productId}...`);
      const variants = await api.get<ProductVariant[]>('/product-variants/', {
        params: { product: productId }
      });
      console.log(`✅ ${variants.length} variantes chargées pour le produit ${productId}`);
      return variants;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error(`❌ Erreur lors du chargement des variantes du produit ${productId}:`, err.message);
      throw new Error('Impossible de charger les variantes');
    }
  }

  // Mettre à jour le statut d'un produit
  async updateProductStatus(productId: number, status: 'draft' | 'active' | 'archived'): Promise<Product> {
    try {
      console.log(`🔄 Mise à jour du statut du produit ${productId} vers: ${status}`);
      
      const product = await api.patch<Product>(`/products/${productId}/`, { status });
      
      console.log('✅ Statut mis à jour avec succès:', product);
      return product;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error(`❌ Erreur lors de la mise à jour du statut du produit ${productId}:`, err.message);
      throw new Error('Impossible de mettre à jour le statut');
    }
  }

  // Dupliquer un produit
  async duplicateProduct(productId: number): Promise<Product> {
    try {
      console.log(`🔄 Duplication du produit ${productId}...`);
      
      const product = await api.post<Product>(`/products/${productId}/duplicate/`);
      
      console.log('✅ Produit dupliqué avec succès:', product);
      return product;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error(`❌ Erreur lors de la duplication du produit ${productId}:`, err.message);
      throw new Error('Impossible de dupliquer le produit');
    }
  }

  // Récupérer le stock d'un produit
  async getProductStock(productId: number): Promise<Stock[]> {
    try {
      console.log(`🔄 Chargement du stock du produit ${productId}...`);
      const stock = await api.get<Stock[]>('/stocks/', {
        params: { product: productId }
      });
      console.log(`✅ Stock chargé pour le produit ${productId}:`, stock);
      return stock;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error(`❌ Erreur lors du chargement du stock du produit ${productId}:`, err.message);
      throw new Error('Impossible de charger le stock');
    }
  }

  // Mettre à jour les informations de stock
  async updateStock(stockId: number, stockData: Partial<Stock>): Promise<Stock> {
    try {
      console.log(`🔄 Mise à jour du stock ${stockId}...`, stockData);
      
      const stock = await api.patch<Stock>(`/stocks/${stockId}/`, stockData);
      
      console.log('✅ Stock mis à jour avec succès:', stock);
      return stock;
    } catch (error) {
      // CORRECTION : Gestion du type unknown
      const err = error as ApiError;
      console.error(`❌ Erreur lors de la mise à jour du stock ${stockId}:`, err.message);
      throw new Error('Impossible de mettre à jour le stock');
    }
  }
}

export default new ProductService();