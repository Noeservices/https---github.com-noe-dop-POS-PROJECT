// src/pages/Inventory.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  Plus, 
  Download, 
  Edit, 
  FileText, 
  AlertTriangle, 
  CheckCircle,
  RefreshCw,
  X,
  MoreVertical,
  TrendingUp,
  BarChart3,
  DollarSign,
  Building,
  Calendar,
  User
} from 'lucide-react';
import { inventoryService, InventoryUtils, Inventory, InventoryStats, InventoryItem } from '../services/inventoryService';

// Composant de chargement
const LoadingState: React.FC<{ message?: string }> = ({ message = "Chargement des inventaires..." }) => (
  <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <p className="text-gray-600 text-lg font-medium">{message}</p>
      <p className="text-gray-400 text-sm mt-2">Récupération des données en cours</p>
    </div>
  </div>
);

// Composant d'erreur
const ErrorState: React.FC<{ 
  message: string;
  onRetry: () => void;
}> = ({ message, onRetry }) => (
  <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
    <div className="text-center max-w-md">
      <div className="text-rose-500 mb-4">
        <FileText className="h-16 w-16 mx-auto" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">Erreur de chargement</h3>
      <p className="text-gray-500 mb-6">{message}</p>
      <button
        onClick={onRetry}
        className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition-all font-medium"
      >
        <RefreshCw className="h-4 w-4 inline mr-2" />
        Réessayer
      </button>
    </div>
  </div>
);

// Composant Carte de Statistiques
const StatCard: React.FC<{
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  color: 'blue' | 'green' | 'red' | 'orange' | 'indigo' | 'emerald';
  loading?: boolean;
}> = ({ title, value, subtitle, icon, color, loading = false }) => {
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    red: 'from-red-500 to-red-600',
    orange: 'from-orange-500 to-orange-600',
    indigo: 'from-indigo-500 to-indigo-600',
    emerald: 'from-emerald-500 to-emerald-600'
  };

  const bgColorClasses = {
    blue: 'bg-blue-50',
    green: 'bg-green-50',
    red: 'bg-red-50',
    orange: 'bg-orange-50',
    indigo: 'bg-indigo-50',
    emerald: 'bg-emerald-50'
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-3"></div>
          <div className="h-8 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div className="h-3 bg-gray-200 rounded w-1/3"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-all duration-300">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600 mb-2">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
          {subtitle && (
            <p className="text-xs text-gray-500 font-medium mt-2">{subtitle}</p>
          )}
        </div>
        <div className={`p-3 rounded-2xl ${bgColorClasses[color]}`}>
          <div className={`bg-gradient-to-br ${colorClasses[color]} p-2 rounded-xl text-white`}>
            {icon}
          </div>
        </div>
      </div>
    </div>
  );
};

// Badge de Statut
const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const statusConfig = {
    'completed': { 
      label: 'Complété', 
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: CheckCircle
    },
    'pending': { 
      label: 'En attente', 
      color: 'bg-amber-50 text-amber-700 border-amber-200',
      icon: AlertTriangle
    },
    'in_progress': { 
      label: 'En cours', 
      color: 'bg-blue-50 text-blue-700 border-blue-200',
      icon: RefreshCw
    },
    'cancelled': { 
      label: 'Annulé', 
      color: 'bg-rose-50 text-rose-700 border-rose-200',
      icon: X
    }
  };

  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
  const Icon = config.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-medium text-sm ${config.color}`}>
      <Icon className="h-3 w-3" />
      {config.label}
    </span>
  );
};

// Carte d'Inventaire
const InventoryCard: React.FC<{
  inventory: Inventory;
  onViewDetails: (inventory: Inventory) => void;
}> = ({ inventory, onViewDetails }) => {
  const variancePercentage = inventory.total_items > 0 ? 
    ((inventory.total_items - inventory.total_items) / inventory.total_items) * 100 : 0;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-md transition-all duration-300">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-50 rounded-2xl">
            <FileText className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{inventory.reference}</h3>
            <p className="text-sm text-gray-600">{inventory.store_name}</p>
          </div>
        </div>
        <StatusBadge status={inventory.status} />
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-600">Date comptage</p>
            <p className="font-medium text-gray-900">
              {InventoryUtils.formatDate(inventory.count_date)}
            </p>
          </div>
          <div>
            <p className="text-gray-600">Créé par</p>
            <p className="font-medium text-gray-900 flex items-center gap-1">
              <User className="h-3 w-3" />
              {inventory.created_by_name}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 text-sm">
          <div className="text-center">
            <p className="text-gray-600">Articles</p>
            <p className="font-bold text-gray-900 text-lg">{inventory.total_items}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-600">Variantes</p>
            <p className="font-bold text-gray-900 text-lg">{inventory.total_variants}</p>
          </div>
          <div className="text-center">
            <p className="text-gray-600">Valeur</p>
            <p className="font-bold text-gray-900 text-lg">
              {InventoryUtils.formatCurrency(inventory.total_value)}
            </p>
          </div>
        </div>

        {inventory.notes && (
          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-sm text-gray-600">{inventory.notes}</p>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <button
            onClick={() => onViewDetails(inventory)}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            Voir détails
          </button>
          <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">
            <MoreVertical className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

// Modal de Détails d'Inventaire
const InventoryDetailsModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  inventory: Inventory | null;
  items: InventoryItem[];
}> = ({ isOpen, onClose, inventory, items }) => {
  const [loading, setLoading] = useState(false);

  if (!isOpen || !inventory) return null;

  const totalVariance = items.reduce((sum, item) => sum + item.variance, 0);
  const totalExpected = items.reduce((sum, item) => sum + item.expected_quantity, 0);
  const totalCounted = items.reduce((sum, item) => sum + item.counted_quantity, 0);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-8 border-b border-gray-100">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Détails de l'Inventaire</h2>
            <p className="text-gray-600 mt-1">{inventory.reference}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors hover:bg-gray-100 rounded-2xl"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-8 space-y-6">
          {/* En-tête */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100">
              <div className="flex items-center gap-3 mb-3">
                <Building className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-sm text-gray-600">Magasin</p>
                  <p className="font-semibold text-gray-900">{inventory.store_name}</p>
                </div>
              </div>
              <StatusBadge status={inventory.status} />
            </div>

            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-100">
              <div className="flex items-center gap-3 mb-3">
                <Calendar className="h-5 w-5 text-green-600" />
                <div>
                  <p className="text-sm text-gray-600">Date de comptage</p>
                  <p className="font-semibold text-gray-900">
                    {InventoryUtils.formatDate(inventory.count_date)}
                  </p>
                </div>
              </div>
              <p className="text-sm text-gray-600">
                Créé le {InventoryUtils.formatDate(inventory.created_at)}
              </p>
            </div>

            <div className="bg-gradient-to-r from-purple-50 to-violet-50 rounded-2xl p-6 border border-purple-100">
              <div className="flex items-center gap-3 mb-3">
                <User className="h-5 w-5 text-purple-600" />
                <div>
                  <p className="text-sm text-gray-600">Responsable</p>
                  <p className="font-semibold text-gray-900">{inventory.created_by_name}</p>
                </div>
              </div>
              <p className="text-sm text-gray-600">
                Dernière modif: {InventoryUtils.formatDate(inventory.updated_at)}
              </p>
            </div>
          </div>

          {/* Résumé */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-white rounded-2xl border border-gray-200">
              <p className="text-2xl font-bold text-gray-900">{inventory.total_items}</p>
              <p className="text-sm text-gray-600">Articles total</p>
            </div>
            <div className="text-center p-4 bg-white rounded-2xl border border-gray-200">
              <p className="text-2xl font-bold text-gray-900">{inventory.total_variants}</p>
              <p className="text-sm text-gray-600">Variantes</p>
            </div>
            <div className="text-center p-4 bg-white rounded-2xl border border-gray-200">
              <p className="text-2xl font-bold text-gray-900">
                {InventoryUtils.formatCurrency(inventory.total_value)}
              </p>
              <p className="text-sm text-gray-600">Valeur totale</p>
            </div>
            <div className="text-center p-4 bg-white rounded-2xl border border-gray-200">
              <p className={`text-2xl font-bold ${
                totalVariance === 0 ? 'text-emerald-600' : 
                Math.abs(totalVariance) <= 5 ? 'text-amber-600' : 'text-red-600'
              }`}>
                {totalVariance}
              </p>
              <p className="text-sm text-gray-600">Écart total</p>
            </div>
          </div>

          {/* Tableau des items */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Articles inventoriés</h3>
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Produit
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        SKU
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Attendu
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Compté
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Écart
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Valeur
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {items.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-medium text-gray-900">{item.product_name}</div>
                        </td>
                        <td className="px-6 py-4">
                          <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                            {item.product_sku}
                          </code>
                        </td>
                        <td className="px-6 py-4 text-gray-900">{item.expected_quantity}</td>
                        <td className="px-6 py-4 text-gray-900">{item.counted_quantity}</td>
                        <td className="px-6 py-4">
                          <span className={`font-medium ${
                            item.variance === 0 ? 'text-emerald-600' : 
                            Math.abs(item.variance) <= 5 ? 'text-amber-600' : 'text-red-600'
                          }`}>
                            {item.variance > 0 ? '+' : ''}{item.variance}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-medium text-gray-900">
                          {InventoryUtils.formatCurrency(item.total_value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {items.length === 0 && (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">Aucun article trouvé pour cet inventaire</p>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          {inventory.notes && (
            <div className="bg-gray-50 rounded-2xl p-6">
              <h4 className="font-semibold text-gray-900 mb-2">Notes</h4>
              <p className="text-gray-600">{inventory.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Composant Principal
const InventoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [inventories, setInventories] = useState<Inventory[]>([]);
  const [filteredInventories, setFilteredInventories] = useState<Inventory[]>([]);
  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // États pour le modal de détails
  const [detailsModal, setDetailsModal] = useState<{
    isOpen: boolean;
    inventory: Inventory | null;
    items: InventoryItem[];
  }>({ isOpen: false, inventory: null, items: [] });

  // États pour les filtres
  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    store: 'all'
  });

  // Charger les données
  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 Chargement des inventaires depuis l\'API...');
      
      const [inventoriesData, statsData] = await Promise.all([
        inventoryService.getInventories(),
        inventoryService.getInventoryStats()
      ]);

      console.log('✅ Données chargées avec succès:', {
        inventaires: inventoriesData.length,
        'valeur totale': statsData.total_inventory_value
      });

      setInventories(inventoriesData);
      setStats(statsData);
      
    } catch (error: any) {
      console.error('❌ Erreur chargement données:', error);
      setError(error.message || 'Erreur lors du chargement des inventaires');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Appliquer les filtres
  useEffect(() => {
    let filtered = inventories;

    // Filtre recherche
    if (filters.search) {
      filtered = filtered.filter(inv =>
        inv.reference.toLowerCase().includes(filters.search.toLowerCase()) ||
        inv.store_name?.toLowerCase().includes(filters.search.toLowerCase()) ||
        inv.created_by_name?.toLowerCase().includes(filters.search.toLowerCase()) ||
        inv.notes?.toLowerCase().includes(filters.search.toLowerCase())
      );
    }

    // Filtre statut
    if (filters.status !== 'all') {
      filtered = filtered.filter(inv => inv.status === filters.status);
    }

    setFilteredInventories(filtered);
  }, [inventories, filters]);

  const handleViewDetails = async (inventory: Inventory) => {
    try {
      const items = await inventoryService.getInventoryItems(inventory.id);
      setDetailsModal({
        isOpen: true,
        inventory,
        items
      });
    } catch (error) {
      console.error('Erreur chargement détails:', error);
      alert('Erreur lors du chargement des détails');
    }
  };

  const handleCreateInventory = async () => {
    try {
      const newInventory = await inventoryService.createInventory({
        store_id: 1, // Par défaut
        count_date: new Date().toISOString(),
        notes: 'Nouvel inventaire créé via l\'application'
      });
      
      await loadData(); // Recharger les données
      alert('Inventaire créé avec succès !');
    } catch (error: any) {
      console.error('Erreur création inventaire:', error);
      alert(`Erreur: ${error.message}`);
    }
  };

  const refreshData = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Calculer les inventaires en attente
  const pendingInventories = useMemo(() => {
    return inventories.filter(inv => inv.status === 'pending').length;
  }, [inventories]);

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadData} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* En-tête */}
      <div className="bg-white border-b border-gray-200/60 backdrop-blur-sm bg-white/95">
        <div className="max-w-7xl mx-auto px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Gestion des Inventaires
              </h1>
              <p className="text-gray-600 mt-2 flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Suivi des comptages d'inventaire en temps réel
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={refreshData}
                disabled={refreshing}
                className="flex items-center gap-2 px-5 py-2.5 text-gray-700 bg-white border border-gray-300 rounded-2xl hover:bg-gray-50 transition-all duration-200 disabled:opacity-50 font-medium"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                Actualiser
              </button>
              <button 
                onClick={handleCreateInventory}
                className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 font-medium"
              >
                <Plus className="h-5 w-5" />
                Nouvel Inventaire
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-8 py-8">
        {/* Cartes de Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Inventaires"
            value={stats?.total_inventories || 0}
            subtitle="Inventaires créés"
            icon={<FileText className="h-6 w-6" />}
            color="blue"
          />
          <StatCard
            title="Inventaires Complétés"
            value={stats?.completed_inventories || 0}
            subtitle="Comptages terminés"
            icon={<CheckCircle className="h-6 w-6" />}
            color="emerald"
          />
          <StatCard
            title="En Attente"
            value={pendingInventories}
            subtitle="Nécessitent attention"
            icon={<AlertTriangle className="h-6 w-6" />}
            color="orange"
          />
          <StatCard
            title="Valeur Totale"
            value={InventoryUtils.formatCurrency(stats?.total_inventory_value || 0)}
            subtitle="Valeur des stocks"
            icon={<DollarSign className="h-6 w-6" />}
            color="green"
          />
        </div>

        {/* Barre de Contrôles */}
        <div className="bg-white rounded-3xl border border-gray-200 p-8 mb-8">
          <div className="flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center">
            {/* Recherche */}
            <div className="flex-1 w-full lg:max-w-lg">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                <input
                  type="text"
                  placeholder="Rechercher par référence, magasin, responsable..."
                  className="w-full pl-12 pr-4 py-4 border-2 border-gray-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-lg"
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                />
              </div>
            </div>

            {/* Filtres */}
            <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
              <div className="flex gap-3">
                <select
                  value={filters.status}
                  onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                  className="border-2 border-gray-200 rounded-2xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors min-w-40"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="completed">Complété</option>
                  <option value="pending">En attente</option>
                  <option value="in_progress">En cours</option>
                  <option value="cancelled">Annulé</option>
                </select>
              </div>
              
              <div className="flex gap-3">
                <button className="flex items-center gap-2 px-5 py-3 text-gray-700 bg-white border-2 border-gray-200 rounded-2xl hover:bg-gray-50 transition-colors font-medium">
                  <Download className="h-4 w-4" />
                  Exporter
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Grille des Inventaires */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Historique des Inventaires</h2>
              <p className="text-gray-600 mt-1">
                {filteredInventories.length} inventaire{filteredInventories.length > 1 ? 's' : ''} sur {inventories.length} au total
              </p>
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <CheckCircle className="h-4 w-4 text-emerald-500" />
                {inventories.filter(inv => inv.status === 'completed').length} complétés
              </span>
              <span className="flex items-center gap-1">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                {pendingInventories} en attente
              </span>
            </div>
          </div>

          {filteredInventories.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredInventories.map((inventory) => (
                <InventoryCard
                  key={inventory.id}
                  inventory={inventory}
                  onViewDetails={handleViewDetails}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-white rounded-3xl border border-gray-200">
              <div className="text-gray-300 mb-4">
                <FileText className="h-16 w-16 mx-auto" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun inventaire trouvé</h3>
              <p className="text-gray-500 max-w-md mx-auto">
                {inventories.length === 0 
                  ? "Aucun inventaire n'a été créé pour le moment. Commencez par créer votre premier inventaire."
                  : "Aucun inventaire ne correspond à vos critères de recherche."
                }
              </p>
              {inventories.length === 0 && (
                <button 
                  onClick={handleCreateInventory}
                  className="mt-6 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition-all font-medium"
                >
                  <Plus className="h-4 w-4 inline mr-2" />
                  Créer le premier inventaire
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal de Détails */}
      <InventoryDetailsModal
        isOpen={detailsModal.isOpen}
        onClose={() => setDetailsModal({ isOpen: false, inventory: null, items: [] })}
        inventory={detailsModal.inventory}
        items={detailsModal.items}
      />
    </div>
  );
};

export default InventoryPage;