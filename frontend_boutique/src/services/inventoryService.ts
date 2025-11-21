// src/services/inventoryService.ts
import { api } from './api';

// Types basés sur votre structure de base de données
export interface Inventory {
  id: number;
  created_at: string;
  updated_at: string;
  is_active: boolean;
  metadata: {
    created_by: string;
    last_updated: string;
  };
  reference: string;
  count_date: string;
  status: 'completed' | 'pending' | 'cancelled' | 'in_progress';
  total_items: number;
  total_variants: number;
  total_value: number;
  notes?: string;
  store_id: number;
  store_name?: string;
  created_by_name?: string;
}

export interface InventoryItem {
  id: number;
  inventory: number;
  product: number;
  product_name: string;
  product_sku: string;
  expected_quantity: number;
  counted_quantity: number;
  variance: number;
  cost_price: number;
  total_value: number;
  notes?: string;
}

export interface InventoryStats {
  total_inventories: number;
  completed_inventories: number;
  pending_inventories: number;
  total_items_counted: number;
  total_inventory_value: number;
  average_variance: number;
}

class InventoryService {
  /**
   * Récupère tous les inventaires depuis votre API Django
   */
  async getInventories(): Promise<Inventory[]> {
    try {
      console.log('🔄 Chargement des inventaires depuis l\'API Django...');
      
      const endpoints = [
        '/inventories/',
        '/inventory-counts/',
        '/inventory/'
      ];

      for (const endpoint of endpoints) {
        try {
          const response = await api.get<any[]>(endpoint);
          console.log(`✅ Inventaires reçus de ${endpoint}:`, response.length);
          
          if (Array.isArray(response)) {
            return this.transformInventoryData(response);
          }
        } catch (error: any) {
          console.log(`❌ Endpoint ${endpoint} non disponible:`, error.message);
          continue;
        }
      }

      throw new Error('Aucun endpoint d\'inventaire disponible');
      
    } catch (error: any) {
      console.error('❌ Erreur getInventories:', error);
      throw new Error(`Impossible de charger les inventaires: ${error.message}`);
    }
  }

  /**
   * Transforme les données de l'API en format frontend
   */
  private transformInventoryData(apiData: any[]): Inventory[] {
    return apiData.map((inventory: any) => {
      console.log('📦 Transformation des données inventory:', inventory);
      
      return {
        id: inventory.id,
        created_at: inventory.created_at,
        updated_at: inventory.updated_at,
        is_active: inventory.is_active,
        metadata: inventory.metadata || {
          created_by: 'System',
          last_updated: inventory.updated_at
        },
        reference: inventory.reference,
        count_date: inventory.count_date,
        status: inventory.status,
        total_items: inventory.total_items,
        total_variants: inventory.total_variants,
        total_value: inventory.total_value,
        notes: inventory.notes,
        store_id: inventory.store_id,
        store_name: inventory.store_name || `Magasin ${inventory.store_id}`,
        created_by_name: inventory.created_by_name || inventory.metadata?.created_by || 'System'
      };
    });
  }

  /**
   * Récupère les items d'un inventaire spécifique
   */
  async getInventoryItems(inventoryId: number): Promise<InventoryItem[]> {
    try {
      console.log(`📋 Chargement des items pour l'inventaire ${inventoryId}...`);
      
      const endpoints = [
        `/inventories/${inventoryId}/items/`,
        `/inventory-counts/${inventoryId}/items/`,
        `/inventory-items/?inventory=${inventoryId}`
      ];

      for (const endpoint of endpoints) {
        try {
          const response = await api.get<any[]>(endpoint);
          console.log(`✅ Items reçus pour l'inventaire ${inventoryId}:`, response.length);
          return response.map((item: any) => ({
            id: item.id,
            inventory: item.inventory,
            product: item.product,
            product_name: item.product_name,
            product_sku: item.product_sku,
            expected_quantity: item.expected_quantity,
            counted_quantity: item.counted_quantity,
            variance: item.variance,
            cost_price: item.cost_price,
            total_value: item.total_value,
            notes: item.notes
          }));
        } catch (error: any) {
          if (error.response?.status !== 404) {
            console.log(`❌ Endpoint ${endpoint} erreur:`, error.message);
          }
          continue;
        }
      }

      return [];
      
    } catch (error: any) {
      console.error('❌ Erreur getInventoryItems:', error);
      return [];
    }
  }

  /**
   * Récupère les statistiques d'inventaire
   */
  async getInventoryStats(): Promise<InventoryStats> {
    try {
      console.log('📊 Chargement des statistiques d\'inventaire...');
      
      // Essayer l'endpoint stats dédié
      try {
        const stats = await api.get<InventoryStats>('/inventory/stats/');
        console.log('📊 Stats d\'inventaire reçues:', stats);
        return stats;
      } catch (error) {
        console.log('❌ Endpoint stats non disponible, calcul depuis inventaires...');
      }

      // Fallback: calculer les stats depuis les inventaires
      const inventories = await this.getInventories();
      return this.calculateInventoryStats(inventories);
      
    } catch (error: any) {
      console.error('❌ Erreur getInventoryStats:', error);
      return {
        total_inventories: 0,
        completed_inventories: 0,
        pending_inventories: 0,
        total_items_counted: 0,
        total_inventory_value: 0,
        average_variance: 0
      };
    }
  }

  /**
   * Calcule les stats depuis les inventaires
   */
  private calculateInventoryStats(inventories: Inventory[]): InventoryStats {
    const total_inventories = inventories.length;
    const completed_inventories = inventories.filter(inv => inv.status === 'completed').length;
    const pending_inventories = inventories.filter(inv => inv.status === 'pending').length;
    const total_items_counted = inventories.reduce((sum, inv) => sum + inv.total_items, 0);
    const total_inventory_value = inventories.reduce((sum, inv) => sum + inv.total_value, 0);
    
    // Calcul simplifié de la variance moyenne
    const average_variance = inventories.length > 0 ? 
      inventories.reduce((sum, inv) => sum + (inv.total_items > 0 ? 0 : 5), 0) / inventories.length : 0;

    console.log('📈 Stats d\'inventaire calculées:', {
      total_inventories,
      completed_inventories,
      pending_inventories,
      total_items_counted,
      total_inventory_value,
      average_variance
    });

    return {
      total_inventories,
      completed_inventories,
      pending_inventories,
      total_items_counted,
      total_inventory_value,
      average_variance
    };
  }

  /**
   * Crée un nouvel inventaire
   */
  async createInventory(inventoryData: {
    store_id: number;
    count_date: string;
    notes?: string;
  }): Promise<Inventory> {
    try {
      console.log('🔄 Création d\'un nouvel inventaire:', inventoryData);

      const endpoints = [
        '/inventories/',
        '/inventory-counts/',
        '/inventory/'
      ];

      for (const endpoint of endpoints) {
        try {
          // Générer une référence automatique
          const reference = `INV-${new Date().getFullYear()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
          
          const apiData = {
            ...inventoryData,
            reference,
            status: 'pending',
            total_items: 0,
            total_variants: 0,
            total_value: 0,
            is_active: true
          };

          const response = await api.post(endpoint, apiData);
          console.log('✅ Inventaire créé avec succès:', response);
          return response;
        } catch (error: any) {
          if (error.response?.status === 404) {
            console.log(`❌ Endpoint ${endpoint} non disponible`);
            continue;
          }
          throw error;
        }
      }

      throw new Error('Aucun endpoint de création d\'inventaire disponible');
      
    } catch (error: any) {
      console.error('❌ Erreur createInventory:', error);
      throw new Error(`Impossible de créer l'inventaire: ${error.response?.data?.detail || error.message}`);
    }
  }

  /**
   * Met à jour un inventaire
   */
  async updateInventory(inventoryId: number, updates: Partial<Inventory>): Promise<Inventory> {
    try {
      console.log(`🔄 Mise à jour de l'inventaire ${inventoryId}:`, updates);

      const endpoints = [
        `/inventories/${inventoryId}/`,
        `/inventory-counts/${inventoryId}/`
      ];

      for (const endpoint of endpoints) {
        try {
          const response = await api.patch(endpoint, updates);
          console.log('✅ Inventaire mis à jour:', response);
          return response;
        } catch (error: any) {
          if (error.response?.status === 404) {
            continue;
          }
          throw error;
        }
      }

      throw new Error('Aucun endpoint de mise à jour d\'inventaire disponible');
      
    } catch (error: any) {
      console.error('❌ Erreur updateInventory:', error);
      throw new Error(`Impossible de mettre à jour l'inventaire: ${error.message}`);
    }
  }

  /**
   * Récupère les magasins
   */
  async getStores(): Promise<any[]> {
    try {
      const stores = await api.get('/stores/');
      return stores;
    } catch (error) {
      console.error('Erreur getStores:', error);
      return [];
    }
  }

  /**
   * Test la connexion à l'API
   */
  async testConnection(): Promise<boolean> {
    try {
      await api.get('/');
      return true;
    } catch (error) {
      console.error('❌ Connexion API échouée:', error);
      return false;
    }
  }
}

export const inventoryService = new InventoryService();

// Utilitaires pour les inventaires
export class InventoryUtils {
  static getStatusColor(status: string): string {
    const statusColors = {
      'completed': 'bg-emerald-50 text-emerald-700 border-emerald-200',
      'pending': 'bg-amber-50 text-amber-700 border-amber-200',
      'in_progress': 'bg-blue-50 text-blue-700 border-blue-200',
      'cancelled': 'bg-red-50 text-red-700 border-red-200'
    };
    return statusColors[status as keyof typeof statusColors] || 'bg-gray-50 text-gray-700 border-gray-200';
  }

  static getStatusDisplay(status: string): string {
    const statusDisplay = {
      'completed': 'Complété',
      'pending': 'En attente',
      'in_progress': 'En cours',
      'cancelled': 'Annulé'
    };
    return statusDisplay[status as keyof typeof statusDisplay] || status;
  }

  static formatCurrency(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  }

  static formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  static calculateVariancePercentage(expected: number, counted: number): number {
    if (expected === 0) return 0;
    return ((counted - expected) / expected) * 100;
  }

  static getVarianceColor(variance: number): string {
    if (variance === 0) return 'text-emerald-600';
    if (Math.abs(variance) <= 5) return 'text-amber-600';
    return 'text-red-600';
  }
}