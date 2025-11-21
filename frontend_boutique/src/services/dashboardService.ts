// src/services/dashboardService.ts
import { apiService } from './api';

// Interfaces pour les données du Dashboard
export interface Shop {
  id: string;
  name: string;
  daily_revenue?: number;
  dailyRevenue?: number;
  currency: string;
  address?: string;
  city?: string;
  country?: string;
  total_employees?: number;
  total_products?: number;
  store_type_name?: string;
  network_name?: string;
  address_details?: {
    full_address: string;
    city: string;
    country: string;
  };
  phone?: string;
  email?: string;
  is_active?: boolean;
}

export interface Sale {
  id: string;
  ticket_number?: string;
  ticketNumber?: string;
  employee_name?: string;
  employeeName?: string;
  date: string;
  sale_date?: string;
  total_amount?: number;
  totalAmount?: number;
  currency: string;
  employee?: number;
  store?: number;
}

export interface Employee {
  id: string;
  last_name?: string;
  lastName?: string;
  first_name?: string;
  firstName?: string;
  full_name?: string;
  last_connection?: string;
  lastConnection?: string;
  total_sales?: number;
  totalSales?: number;
  currency: string;
  is_online?: boolean;
  isOnline?: boolean;
  position?: string;
  role_name?: string;
  email?: string;
  phone?: string;
  store?: number;
  store_name?: string;
  is_active?: boolean;
  user?: {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    full_name: string;
    phone: string;
    user_type_name: string;
  };
  hire_date?: string;
  salary?: string;
  department_name?: string;
}

export interface DashboardStats {
  total_shops?: number;
  totalShops?: number;
  total_revenue?: number;
  totalRevenue?: number;
  total_employees?: number;
  totalEmployees?: number;
  total_sales_today?: number;
  totalSalesToday?: number;
  daily_sales?: number;
}

// Service final - corrigé pour la pagination Django
export const dashboardService = {
  // Récupérer les statistiques du dashboard
  async getStats(): Promise<DashboardStats> {
    try {
      console.log('📊 Tentative de récupération des statistiques...');
      
      // Essayer l'endpoint des statistiques (peut encore échouer)
      try {
        const response = await apiService.get<any>('/stats/daily-sales/');
        console.log('✅ Stats daily-sales reçues:', response);
        
        // Adapter selon la structure de réponse
        if (response.data && Array.isArray(response.data)) {
          const today = new Date().toISOString().split('T')[0];
          const todayData = response.data.find((item: any) => item.date === today);
          
          return {
            totalSalesToday: todayData?.total_transactions || 0,
            daily_sales: todayData?.total_sales || 0,
            totalRevenue: todayData?.total_sales || 0
          };
        }
        
        return this.normalizeStats(response);
      } catch (statsError) {
        console.log('❌ Endpoint stats non disponible, calcul depuis autres données...');
      }
      
      // Fallback: calculer les stats depuis les autres endpoints qui fonctionnent
      const [shops, employees, sales] = await Promise.all([
        this.getShopsRevenue(),
        this.getEmployeesPerformance(),
        this.getRecentSales()
      ]);
      
      const today = new Date().toISOString().split('T')[0];
      const todaySales = sales.filter(sale => sale.date.includes(today));
      
      return {
        totalShops: shops.length,
        totalEmployees: employees.length,
        totalSalesToday: todaySales.length,
        totalRevenue: todaySales.reduce((sum, sale) => sum + (sale.total_amount || sale.totalAmount || 0), 0),
        daily_sales: todaySales.reduce((sum, sale) => sum + (sale.total_amount || sale.totalAmount || 0), 0)
      };
    } catch (error) {
      console.error('❌ Erreur lors de la récupération des stats:', error);
      return {
        totalShops: 0,
        totalRevenue: 0,
        totalEmployees: 0,
        totalSalesToday: 0,
        daily_sales: 0
      };
    }
  },

  // Récupérer les boutiques - CORRIGÉ POUR LA PAGINATION
  async getShopsRevenue(): Promise<Shop[]> {
    try {
      console.log('🔄 Chargement des boutiques...');
      const response = await apiService.get<any>('/stores/');
      console.log('🛒 Réponse complète boutiques:', response);
      
      // Gérer la pagination Django - extraire les résultats
      const shopsData = response.data?.results || response.data || [];
      const shops = Array.isArray(shopsData) ? shopsData : [];
      
      console.log(`✅ ${shops.length} boutiques reçues`);
      return shops.map(shop => this.normalizeShop(shop));
    } catch (error) {
      console.error('❌ Erreur lors de la récupération des boutiques:', error);
      return [];
    }
  },

  // Récupérer les ventes récentes - CORRIGÉ POUR LA PAGINATION
  async getRecentSales(): Promise<Sale[]> {
    try {
      console.log('🔄 Chargement des ventes récentes...');
      const response = await apiService.get<any>('/sales/');
      console.log('💰 Réponse complète ventes:', response);
      
      // Gérer la pagination Django - extraire les résultats
      const salesData = response.data?.results || response.data || [];
      const sales = Array.isArray(salesData) ? salesData : [];
      
      console.log(`✅ ${sales.length} ventes reçues`);
      
      // Trier par date et prendre les 10 dernières
      return sales
        .sort((a, b) => new Date(b.sale_date || b.date).getTime() - new Date(a.sale_date || a.date).getTime())
        .slice(0, 10)
        .map(sale => this.normalizeSale(sale));
    } catch (error) {
      console.error('❌ Erreur lors de la récupération des ventes:', error);
      return [];
    }
  },

  // Récupérer les performances des employés - CORRIGÉ POUR LA PAGINATION
  async getEmployeesPerformance(): Promise<Employee[]> {
    try {
      console.log('🔄 Chargement des employés...');
      const response = await apiService.get<any>('/employees/');
      console.log('👥 Réponse complète employés:', response);
      
      // Gérer la pagination Django - extraire les résultats
      const employeesData = response.data?.results || response.data || [];
      const employees = Array.isArray(employeesData) ? employeesData : [];
      
      console.log(`✅ ${employees.length} employés reçus`);
      return employees.map(emp => this.normalizeEmployee(emp));
    } catch (error) {
      console.error('❌ Erreur lors de la récupération des employés:', error);
      return [];
    }
  },

  // Créer une nouvelle boutique
  async createShop(shopData: {
    name: string;
    address?: string;
    city?: string;
    country?: string;
    phone?: string;
    email?: string;
    currency?: string;
    description?: string;
  }): Promise<Shop> {
    try {
      console.log('➕ Création boutique:', shopData);
      const response = await apiService.post<any>('/stores/', {
        name: shopData.name,
        address: shopData.address || 'Adresse à définir',
        city: shopData.city || 'Ville à définir',
        country: shopData.country || 'Côte d\'Ivoire',
        currency: shopData.currency || 'FCFA'
      });
      return this.normalizeShop(response);
    } catch (error) {
      console.error('❌ Erreur lors de la création de la boutique:', error);
      throw error;
    }
  },

  // Créer un nouvel employé
  async createEmployee(employeeData: {
    first_name: string;
    last_name: string;
    email: string;
    phone?: string;
    position?: string;
    store?: number;
  }): Promise<Employee> {
    try {
      console.log('➕ Création employé:', employeeData);
      const response = await apiService.post<any>('/employees/', {
        first_name: employeeData.first_name,
        last_name: employeeData.last_name,
        email: employeeData.email,
        phone: employeeData.phone || '+225 00 00 00 00 00',
        position: employeeData.position || 'Vendeur',
        store: employeeData.store,
        is_active: true
      });
      return this.normalizeEmployee(response);
    } catch (error) {
      console.error('❌ Erreur lors de la création de l\'employé:', error);
      throw error;
    }
  },

  // Fonction pour récupérer toutes les données du dashboard
  async getDashboardData(): Promise<{
    stats: DashboardStats;
    stores: Shop[];
    sales: Sale[];
    employees: Employee[];
  }> {
    try {
      console.log('📊 Chargement de toutes les données du dashboard...');
      
      const [stats, stores, sales, employees] = await Promise.all([
        this.getStats(),
        this.getShopsRevenue(),
        this.getRecentSales(),
        this.getEmployeesPerformance()
      ]);

      console.log('✅ Toutes les données du dashboard chargées:', {
        stats,
        storesCount: stores.length,
        salesCount: sales.length,
        employeesCount: employees.length
      });

      return {
        stats,
        stores,
        sales,
        employees
      };
    } catch (error) {
      console.error('❌ Erreur lors du chargement des données du dashboard:', error);
      throw error;
    }
  },

  // Normalisation des données - AMÉLIORÉE
  normalizeShop(shop: any): Shop {
    return {
      id: shop.id?.toString() || '0',
      name: shop.name || 'Boutique sans nom',
      daily_revenue: shop.daily_revenue || shop.dailyRevenue || 0,
      dailyRevenue: shop.daily_revenue || shop.dailyRevenue || 0,
      currency: shop.currency || 'FCFA',
      address: shop.address_details?.full_address || shop.address,
      city: shop.address_details?.city || shop.city,
      country: shop.address_details?.country || shop.country,
      total_employees: shop.total_employees || 0,
      total_products: shop.total_products || 0,
      store_type_name: shop.store_type_name,
      network_name: shop.network_name,
      address_details: shop.address_details,
      phone: shop.phone,
      email: shop.email,
      is_active: shop.is_active !== undefined ? shop.is_active : true
    };
  },

  normalizeSale(sale: any): Sale {
    return {
      id: sale.id?.toString() || '0',
      ticket_number: sale.ticket_number || sale.ticketNumber || `TKT-${sale.id}`,
      ticketNumber: sale.ticket_number || sale.ticketNumber || `TKT-${sale.id}`,
      employee_name: sale.employee_name || sale.employeeName,
      employeeName: sale.employee_name || sale.employeeName,
      date: sale.sale_date || sale.date || new Date().toISOString(),
      sale_date: sale.sale_date || sale.date || new Date().toISOString(),
      total_amount: sale.total_amount || sale.totalAmount || 0,
      totalAmount: sale.total_amount || sale.totalAmount || 0,
      currency: sale.currency || 'FCFA',
      employee: sale.employee || sale.employee_id,
      store: sale.store || sale.store_id
    };
  },

  normalizeEmployee(employee: any): Employee {
    const userData = employee.user || {};
    
    const normalizedEmployee = {
      id: employee.id?.toString() || userData.id?.toString() || '0',
      last_name: employee.last_name || userData.last_name || employee.lastName || 'Nom',
      lastName: employee.last_name || userData.last_name || employee.lastName || 'Nom',
      first_name: employee.first_name || userData.first_name || employee.firstName || 'Prénom',
      firstName: employee.first_name || userData.first_name || employee.firstName || 'Prénom',
      full_name: userData.full_name || `${userData.first_name || ''} ${userData.last_name || ''}`.trim() || 'Nom Complet',
      last_connection: employee.last_login || userData.last_login || employee.lastConnection,
      lastConnection: employee.last_login || userData.last_login || employee.lastConnection,
      total_sales: employee.total_sales || employee.totalSales || 0,
      totalSales: employee.total_sales || employee.totalSales || 0,
      currency: employee.currency || 'FCFA',
      is_online: employee.is_online || employee.isOnline || false,
      isOnline: employee.is_online || employee.isOnline || false,
      position: employee.position || employee.role_name || employee.role || 'Vendeur',
      role_name: employee.role_name || employee.role || 'Vendeur',
      email: employee.email || userData.email,
      phone: employee.phone || userData.phone,
      store: employee.store || employee.store_id,
      store_name: employee.store_name,
      is_active: employee.is_active !== undefined ? employee.is_active : true,
      user: employee.user,
      hire_date: employee.hire_date,
      salary: employee.salary,
      department_name: employee.department_name
    };
    
    return normalizedEmployee;
  },

  normalizeStats(stats: any): DashboardStats {
    if (stats.data && Array.isArray(stats.data)) {
      const today = new Date().toISOString().split('T')[0];
      const todayData = stats.data.find((item: any) => item.date === today);
      
      return {
        totalSalesToday: todayData?.total_transactions || 0,
        daily_sales: todayData?.total_sales || 0,
        totalRevenue: todayData?.total_sales || 0
      };
    }
    
    return {
      total_shops: stats.total_stores || stats.totalShops || 0,
      totalShops: stats.total_stores || stats.totalShops || 0,
      total_revenue: stats.total_revenue || stats.totalRevenue || 0,
      totalRevenue: stats.total_revenue || stats.totalRevenue || 0,
      total_employees: stats.total_employees || stats.totalEmployees || 0,
      totalEmployees: stats.total_employees || stats.totalEmployees || 0,
      total_sales_today: stats.total_sales_today || stats.totalSalesToday || 0,
      totalSalesToday: stats.total_sales_today || stats.totalSalesToday || 0,
      daily_sales: stats.daily_sales || stats.dailySales || 0
    };
  }
};

export default dashboardService;