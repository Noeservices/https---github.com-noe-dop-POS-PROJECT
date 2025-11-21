// src/pages/Dashboard.tsx
import React, { useEffect, useState } from 'react';
import { Card } from '@components/ui/Card';
import { Button } from '@components/ui/Button';
import { useAuth } from '@hooks/useAuth';
import { dashboardService, Shop, Sale, Employee, DashboardStats } from '@services/dashboardService';

// Types pour les données unifiées
interface UnifiedDashboardData {
  stats: DashboardStats;
  stores: Shop[];
  sales: Sale[];
  employees: Employee[];
}

// Icônes SVG professionnelles
const Icons = {
  Store: () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
  ),
  Users: () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
    </svg>
  ),
  Sales: () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  ),
  Revenue: () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
    </svg>
  ),
  Refresh: () => (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  ),
  Filter: () => (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.207A1 1 0 013 6.5V4z" />
    </svg>
  ),
  TrendingUp: () => (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
    </svg>
  ),
  Calendar: () => (
    <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  Location: () => (
    <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  Email: () => (
    <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  ),
  Phone: () => (
    <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
    </svg>
  )
};

// Composant de badge de statut professionnel
const StatusBadge = ({ isActive }: { isActive: boolean }) => (
  <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium transition-all duration-200 ${
    isActive 
      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
      : 'bg-gray-100 text-gray-600 border border-gray-200'
  }`}>
    <div className={`w-1.5 h-1.5 rounded-full mr-1.5 ${isActive ? 'bg-emerald-500' : 'bg-gray-400'}`}></div>
    {isActive ? 'Actif' : 'Inactif'}
  </div>
);

// Composant de carte métrique professionnel
const MetricCard = ({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  color = 'blue' 
}: { 
  title: string;
  value: string | number;
  icon: React.ComponentType;
  trend?: string;
  color?: 'blue' | 'green' | 'purple' | 'orange';
}) => {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-emerald-500',
    purple: 'bg-purple-500',
    orange: 'bg-orange-500'
  };

  const bgClasses = {
    blue: 'bg-blue-50',
    green: 'bg-emerald-50',
    purple: 'bg-purple-50',
    orange: 'bg-orange-50'
  };

  return (
    <Card className="p-4 bg-white border border-gray-200 rounded-lg shadow-xs hover:shadow-sm transition-all duration-200">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-gray-600 mb-1.5">{title}</p>
          <p className="text-xl font-bold text-gray-900 mb-1.5">{value}</p>
          {trend && (
            <div className="flex items-center gap-1.5">
              <div className={`p-0.5 rounded ${bgClasses[color]}`}>
                <Icons.TrendingUp />
              </div>
              <span className="text-xs font-medium text-emerald-600">{trend}</span>
            </div>
          )}
        </div>
        <div className={`p-2 ${colorClasses[color]} rounded-lg text-white shadow-xs`}>
          <Icon />
        </div>
      </div>
    </Card>
  );
};

// Composant principal Dashboard
const Dashboard: React.FC = () => {
  useAuth();
  const [dashboardData, setDashboardData] = useState<UnifiedDashboardData>({
    stats: {
      totalShops: 0,
      totalEmployees: 0,
      totalSalesToday: 0,
      totalRevenue: 0,
      daily_sales: 0
    },
    stores: [],
    sales: [],
    employees: []
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [, setError] = useState<string | null>(null);
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const [filteredStores, setFilteredStores] = useState<Shop[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [filteredSales, setFilteredSales] = useState<Sale[]>([]);

  const fetchDashboardData = async () => {
    try {
      setRefreshing(true);
      setError(null);
      
      const dashboardData = await dashboardService.getDashboardData();
      setDashboardData(dashboardData);
      setFilteredStores(dashboardData.stores);
      setFilteredEmployees(dashboardData.employees);
      setFilteredSales(dashboardData.sales);

    } catch (error) {
      console.error('Erreur lors du chargement du dashboard:', error);
      setError('Impossible de charger les données depuis le serveur.');
      
      try {
        const [storesData, employeesData, salesData] = await Promise.all([
          dashboardService.getShopsRevenue(),
          dashboardService.getEmployeesPerformance(),
          dashboardService.getRecentSales()
        ]);

        const fallbackData = {
          stats: {
            totalShops: storesData.length,
            totalEmployees: employeesData.length,
            totalSalesToday: salesData.length,
            totalRevenue: 0,
            daily_sales: 0
          },
          stores: storesData,
          sales: salesData,
          employees: employeesData
        };

        setDashboardData(fallbackData);
        setFilteredStores(storesData);
        setFilteredEmployees(employeesData);
        setFilteredSales(salesData);
        setError(null);
      } catch (fallbackError) {
        console.error('Erreur même avec le fallback:', fallbackError);
        const emptyData = {
          stats: {
            totalShops: 0,
            totalEmployees: 0,
            totalSalesToday: 0,
            totalRevenue: 0,
            daily_sales: 0
          },
          stores: [],
          sales: [],
          employees: []
        };
        setDashboardData(emptyData);
        setFilteredStores([]);
        setFilteredEmployees([]);
        setFilteredSales([]);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const formatCurrency = (amount: number, currency: string = 'FCFA') => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount) + ' ' + currency;
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const normalizeId = (id: string | number | undefined): string => {
    if (id === undefined || id === null) return '';
    return id.toString();
  };

  const getEmployeeName = (employeeId: number) => {
    const employeeIdStr = employeeId.toString();
    const employee = dashboardData.employees.find(emp => 
      normalizeId(emp.id) === employeeIdStr
    );
    return employee ? 
      `${employee.first_name || employee.firstName || employee.user?.first_name || ''} ${employee.last_name || employee.lastName || employee.user?.last_name || ''}`.trim() 
      : 'Employé inconnu';
  };

  const getStoreName = (storeId: number) => {
    const storeIdStr = storeId.toString();
    const store = dashboardData.stores.find(s => 
      normalizeId(s.id) === storeIdStr
    );
    return store ? store.name : 'Boutique inconnue';
  };

  const getEmployeeFullName = (employee: Employee) => {
    if (employee.user?.full_name) {
      return employee.user.full_name;
    }
    if (employee.full_name) {
      return employee.full_name;
    }
    return `${employee.first_name || employee.firstName || employee.user?.first_name || ''} ${employee.last_name || employee.lastName || employee.user?.last_name || ''}`.trim() || 'Nom inconnu';
  };

  const getEmployeeRole = (employee: Employee) => {
    return employee.role_name || employee.position || employee.user?.user_type_name || 'Vendeur';
  };

  const getEmployeeStoreName = (employee: Employee) => {
    return employee.store_name || (employee.store ? getStoreName(Number(employee.store)) : 'Non affecté');
  };

  useEffect(() => {
    if (selectedStore === 'all') {
      setFilteredStores(dashboardData.stores);
      setFilteredEmployees(dashboardData.employees);
      setFilteredSales(dashboardData.sales);
    } else {
      const store = dashboardData.stores.find(s => 
        normalizeId(s.id) === selectedStore
      );
      setFilteredStores(store ? [store] : []);

      const employeesForStore = dashboardData.employees.filter(emp => {
        const empStoreId = normalizeId(emp.store);
        return empStoreId === selectedStore || emp.store_name === store?.name;
      });
      setFilteredEmployees(employeesForStore);

      const salesForStore = dashboardData.sales.filter(sale => {
        const saleStoreId = normalizeId(sale.store);
        return saleStoreId === selectedStore;
      });
      setFilteredSales(salesForStore);
    }
  }, [selectedStore, dashboardData]);

  const handleRefresh = () => {
    fetchDashboardData();
  };

  const handleStoreChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedStore(event.target.value);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3"></div>
          <p className="text-gray-700 text-sm font-medium mb-1">Chargement du tableau de bord</p>
          <p className="text-gray-500 text-xs">Initialisation des données en cours...</p>
        </div>
      </div>
    );
  }

  const { stats, stores } = dashboardData;

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-8xl mx-auto space-y-4">
        {/* En-tête professionnel */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 p-4 bg-white rounded-lg border border-gray-200 shadow-xs">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-1 h-6 bg-blue-600 rounded-full"></div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Tableau de Bord</h1>
                <p className="text-gray-600 text-xs mt-0.5">
                  Vue d'ensemble de vos performances commerciales
                </p>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="flex items-center gap-1.5">
                <div className="p-1 bg-blue-50 rounded">
                  <Icons.Filter />
                </div>
                <label htmlFor="store-select" className="text-xs font-medium text-gray-700 whitespace-nowrap">
                  Filtrer par boutique :
                </label>
              </div>
              <select
                id="store-select"
                value={selectedStore}
                onChange={handleStoreChange}
                className="px-3 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white text-sm text-gray-900 transition-colors duration-200"
              >
                <option value="all">Toutes les boutiques</option>
                {stores.map(store => (
                  <option key={normalizeId(store.id)} value={normalizeId(store.id)}>
                    {store.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          <Button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors duration-200 text-xs font-medium shadow-xs hover:shadow-sm"
          >
            <Icons.Refresh />
            <span>Actualiser</span>
          </Button>
        </div>

        {/* Cartes de statistiques professionnelles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <MetricCard
            title="Boutiques Actives"
            value={selectedStore === 'all' ? stats.totalShops || stores.length : filteredStores.length}
            icon={Icons.Store}
            trend="+5%"
            color="blue"
          />
          <MetricCard
            title="Effectif Total"
            value={selectedStore === 'all' ? stats.totalEmployees || filteredEmployees.length : filteredEmployees.length}
            icon={Icons.Users}
            trend="+12%"
            color="green"
          />
          <MetricCard
            title="Ventes du Jour"
            value={selectedStore === 'all' ? stats.totalSalesToday || filteredSales.length : filteredSales.length}
            icon={Icons.Sales}
            trend="+8%"
            color="purple"
          />
          <MetricCard
            title="Chiffre d'Affaires"
            value={formatCurrency(stats.totalRevenue || 0)}
            icon={Icons.Revenue}
            trend="+15.2%"
            color="orange"
          />
        </div>

        {/* Section Performance des Boutiques */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-1 h-4 bg-blue-600 rounded-full"></div>
              <div>
                <h2 className="text-base font-bold text-gray-900">Performance des Boutiques</h2>
                <p className="text-gray-600 text-xs mt-0.5">Chiffre d'affaires journalier par établissement</p>
              </div>
            </div>
            {selectedStore !== 'all' && (
              <div className="bg-blue-600 text-white px-2 py-1 rounded text-xs font-medium">
                {filteredStores[0]?.name}
              </div>
            )}
          </div>
          
          {filteredStores.length === 0 ? (
            <Card className="p-6 text-center bg-white border border-gray-200 rounded-lg">
              <div className="text-gray-300 mb-3">
                <Icons.Store />
              </div>
              <h3 className="text-sm font-semibold text-gray-700 mb-1">
                {selectedStore === 'all' ? 'Aucune Boutique Enregistrée' : 'Boutique Non Trouvée'}
              </h3>
              <p className="text-gray-500 text-xs max-w-md mx-auto">
                {selectedStore === 'all' 
                  ? 'Commencez par ajouter vos boutiques pour visualiser leurs performances.'
                  : 'Aucune donnée disponible pour la boutique sélectionnée.'
                }
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredStores.map((store) => (
                <Card key={normalizeId(store.id)} className="p-3 bg-white border border-gray-200 rounded-lg hover:shadow-xs transition-shadow duration-200">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 text-sm mb-1">
                        {store.name}
                      </h3>
                      <p className="text-lg font-bold text-emerald-600 mb-1">
                        {formatCurrency(store.daily_revenue || store.dailyRevenue || 0)}
                      </p>
                      <p className="text-xs text-gray-500 font-medium">CA Journalier</p>
                    </div>
                    <div className="p-1.5 bg-emerald-50 rounded text-emerald-600">
                      <Icons.Revenue />
                    </div>
                  </div>
                  
                  <div className="space-y-1.5 pt-3 border-t border-gray-100">
                    {store.store_type_name && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-gray-500 font-medium">Type</span>
                        <span className="font-medium text-gray-900">{store.store_type_name}</span>
                      </div>
                    )}
                    {store.total_employees !== undefined && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-gray-500 font-medium">Employés</span>
                        <span className="font-medium text-gray-900">{store.total_employees}</span>
                      </div>
                    )}
                    {store.address_details?.city && (
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 pt-1">
                        <Icons.Location />
                        <span className="font-medium">{store.address_details.city}</span>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Grid des tableaux professionnels */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Section Ventes Récentes */}
          <section>
            <Card className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-3 py-2 border-b border-gray-200 bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-3 bg-purple-600 rounded-full"></div>
                    <div>
                      <h2 className="text-sm font-bold text-gray-900">Ventes Récentes</h2>
                      <p className="text-gray-600 text-xs mt-0.5">Dernières transactions enregistrées</p>
                    </div>
                  </div>
                  {filteredSales.length > 0 && (
                    <div className="bg-purple-600 text-white px-2 py-0.5 rounded text-xs font-medium">
                      {filteredSales.length}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="overflow-hidden">
                {filteredSales.length === 0 ? (
                  <div className="p-4 text-center">
                    <div className="text-gray-300 mb-1.5">
                      <Icons.Sales />
                    </div>
                    <p className="text-gray-700 font-semibold text-sm mb-0.5">Aucune Vente</p>
                    <p className="text-gray-500 text-xs">
                      {selectedStore === 'all' 
                        ? 'Les transactions apparaîtront ici une fois enregistrées.'
                        : 'Aucune vente pour cette boutique.'
                      }
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[400px]">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-2 py-1.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-gray-200">
                            Transaction
                          </th>
                          <th className="px-2 py-1.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-gray-200">
                            Réalisé par
                          </th>
                          <th className="px-2 py-1.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-gray-200">
                            Montant
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-100">
                        {filteredSales.map((sale) => (
                          <tr key={normalizeId(sale.id)} className="hover:bg-gray-50 transition-colors duration-150">
                            <td className="px-2 py-1.5 whitespace-nowrap">
                              <div className="text-xs font-medium text-gray-900">
                                {sale.ticket_number || sale.ticketNumber || `TKT-${sale.id}`}
                              </div>
                              <div className="text-xs text-gray-500 flex items-center gap-0.5 mt-0.5">
                                <Icons.Calendar />
                                {formatDate(sale.date || sale.sale_date || '')}
                              </div>
                            </td>
                            <td className="px-2 py-1.5 whitespace-nowrap text-xs text-gray-700">
                              {sale.employee ? getEmployeeName(Number(sale.employee)) : (sale.employee_name || sale.employeeName || 'Non spécifié')}
                            </td>
                            <td className="px-2 py-1.5 whitespace-nowrap">
                              <div className="text-xs font-semibold text-emerald-600">
                                {formatCurrency(sale.total_amount || sale.totalAmount || 0)}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </Card>
          </section>

          {/* Section Employés Professionnelle */}
          <section>
            <Card className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <div className="px-3 py-2 border-b border-gray-200 bg-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-gray-900">
                      Employés - {selectedStore !== 'all' ? filteredStores[0]?.name : 'Toutes les Boutiques'}
                    </h2>
                  </div>
                  {filteredEmployees.length > 0 && (
                    <div className="bg-blue-600 text-white px-2 py-0.5 rounded text-xs font-medium">
                      {filteredEmployees.length}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="overflow-hidden">
                {filteredEmployees.length === 0 ? (
                  <div className="p-4 text-center">
                    <div className="text-gray-300 mb-1.5">
                      <Icons.Users />
                    </div>
                    <p className="text-gray-700 font-semibold text-sm mb-0.5">Aucun Employé</p>
                    <p className="text-gray-500 text-xs">
                      {selectedStore === 'all' 
                        ? 'Aucun employé enregistré dans le système.'
                        : 'Aucun employé affecté à cette boutique.'
                      }
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[500px]">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-2 py-1.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-gray-200">
                            Employé
                          </th>
                          <th className="px-2 py-1.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-gray-200">
                            Rôle
                          </th>
                          <th className="px-2 py-1.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-gray-200">
                            Boutique
                          </th>
                          <th className="px-2 py-1.5 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider border-b border-gray-200">
                            Statut
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white">
                        {filteredEmployees.map((employee) => (
                          <tr key={normalizeId(employee.id)} className="border-b border-gray-100 hover:bg-gray-50 transition-colors duration-150">
                            <td className="px-2 py-1.5">
                              <div className="text-xs font-medium text-gray-900">
                                {getEmployeeFullName(employee)}
                              </div>
                              <div className="flex flex-col gap-0.5 mt-0.5">
                                {employee.email || employee.user?.email ? (
                                  <div className="flex items-center gap-1 text-xs text-gray-500">
                                    <Icons.Email />
                                    {employee.email || employee.user?.email}
                                  </div>
                                ) : null}
                                {employee.user?.phone ? (
                                  <div className="flex items-center gap-1 text-xs text-gray-500">
                                    <Icons.Phone />
                                    {employee.user.phone}
                                  </div>
                                ) : null}
                              </div>
                            </td>
                            <td className="px-2 py-1.5">
                              <div className="text-xs text-gray-700 bg-gray-50 px-1.5 py-0.5 rounded font-medium">
                                {getEmployeeRole(employee)}
                              </div>
                            </td>
                            <td className="px-2 py-1.5 text-xs text-gray-700">
                              {getEmployeeStoreName(employee)}
                            </td>
                            <td className="px-2 py-1.5">
                              <StatusBadge isActive={employee.is_active !== false} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;