// src/pages/Employees.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { employeesService, Employee, CreateEmployeeWithUserData, User } from '@services/EmployeesService';

interface UserFormData {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  phone2?: string;
  address: string;
  password: string;
  password_confirm: string;
  user_type: number;
}

interface EmployeeFormData {
  user_id: number;
  hire_date: string;
  salary: string;
  emergency_contact: string;
  store: number;
  role: number;
  department?: number;
}

interface ApiError {
  response?: {
    data?: any;
    status?: number;
  };
  message?: string;
}

interface Store {
  id: number;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

// ... (tous les composants d'icônes restent les mêmes)
const PlusIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);

const ChartIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
  </svg>
);

const RefreshIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const SearchIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const EditIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
  </svg>
);

const DeleteIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const CloseIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const UsersIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
  </svg>
);

const UserCheckIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
  </svg>
);

const StoreIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>
);

const UserTagIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const CameraIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

// Composant Avatar avec photo ou initiales
const Avatar: React.FC<{ 
  src?: string | null; 
  alt?: string; 
  firstName?: string; 
  lastName?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ src, alt, firstName, lastName, className = "", size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base'
  };

  const getInitials = () => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  };

  if (src) {
    return (
      <img
        src={src}
        alt={alt || `${firstName} ${lastName}`}
        className={`rounded-full object-cover ${sizeClasses[size]} ${className}`}
      />
    );
  }

  return (
    <div className={`rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold ${sizeClasses[size]} ${className}`}>
      {getInitials()}
    </div>
  );
};

const Employees: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [userFormData, setUserFormData] = useState<UserFormData>({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    phone: '',
    phone2: '',
    address: '',
    password: '',
    password_confirm: '',
    user_type: 4
  });
  
  const [employeeFormData, setEmployeeFormData] = useState<EmployeeFormData>({
    user_id: 0,
    hire_date: new Date().toISOString().split('T')[0],
    salary: '',
    emergency_contact: '',
    store: 1,
    role: 3
  });

  const [userUpdateData, setUserUpdateData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    phone2: '',
    address: ''
  });

  const roles = [
    { id: 1, name: 'Propriétaire' },
    { id: 2, name: 'Gérant' },
    { id: 3, name: 'Employé' },
    { id: 4, name: 'Client' }
  ];

  // Fonction utilitaire pour gérer les erreurs API
  const handleApiError = (error: ApiError, defaultMessage: string): string => {
    if (error.response?.data) {
      const errorData = error.response.data;
      
      if (typeof errorData === 'object') {
        return Object.entries(errorData)
          .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`)
          .join('\n');
      }
      return errorData.message || errorData.toString() || defaultMessage;
    }
    return error.message || defaultMessage;
  };

  // Fonction utilitaire pour formater les dates
  const formatDateForInput = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toISOString().split('T')[0];
    } catch {
      return new Date().toISOString().split('T')[0];
    }
  };

  // Validation des formulaires
  const validateForm = (): string | null => {
    if (formMode === 'create') {
      if (!userFormData.password || userFormData.password.length < 6) {
        return 'Le mot de passe doit contenir au moins 6 caractères';
      }
      if (userFormData.password !== userFormData.password_confirm) {
        return 'Les mots de passe ne correspondent pas';
      }
      if (!userFormData.email.includes('@')) {
        return 'Email invalide';
      }
      if (userFormData.phone && userFormData.phone.length < 10) {
        return 'Numéro de téléphone invalide';
      }
    }
    
    if (!employeeFormData.store) {
      return 'Veuillez sélectionner une boutique';
    }
    
    if (employeeFormData.salary && parseFloat(employeeFormData.salary) <= 0) {
      return 'Le salaire doit être positif';
    }
    
    return null;
  };

  // Service pour récupérer les boutiques depuis l'API
  const fetchStores = async (): Promise<Store[]> => {
    try {
      const response = await fetch('http://localhost:8000/api/stores/');
      
      if (!response.ok) {
        throw new Error(`Erreur ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      if (Array.isArray(data)) {
        return data;
      } else if (data.results && Array.isArray(data.results)) {
        return data.results;
      } else {
        console.warn('Format de réponse inattendu pour les boutiques:', data);
        return [];
      }
    } catch (error) {
      console.error('Erreur lors du chargement des boutiques:', error);
      return [
        { id: 1, name: 'Boutique Principale', address: '123 Rue Principale' },
        { id: 2, name: 'Succursale Nord', address: '456 Avenue du Nord' },
        { id: 3, name: 'Succursale Sud', address: '789 Boulevard Sud' }
      ];
    }
  };

  const fetchEmployeesData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [storesData, employeesData] = await Promise.all([
        fetchStores(),
        employeesService.getEmployees()
      ]);
      
      setStores(storesData);
      setEmployees(employeesData);
      setFilteredEmployees(employeesData);
      
      if (storesData.length > 0 && formMode === 'create') {
        setEmployeeFormData(prev => ({
          ...prev,
          store: storesData[0].id
        }));
      }

    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
      const errorMessage = handleApiError(error as ApiError, 'Impossible de charger les données depuis l\'API.');
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [formMode]);

  // Filtrage des employés
  useEffect(() => {
    let filtered = employees;

    if (selectedStore !== 'all') {
      filtered = filtered.filter(employee => 
        employee.store === parseInt(selectedStore)
      );
    }

    if (selectedRole !== 'all') {
      filtered = filtered.filter(employee => 
        employee.role_name === selectedRole
      );
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(employee =>
        employee.full_name?.toLowerCase().includes(term) ||
        employee.user?.full_name?.toLowerCase().includes(term) ||
        employee.role_name?.toLowerCase().includes(term) ||
        (employee.user?.address && employee.user.address.toLowerCase().includes(term)) ||
        (employee.user?.phone && employee.user.phone.includes(term)) ||
        employee.user?.email?.toLowerCase().includes(term) ||
        employee.user?.username?.toLowerCase().includes(term)
      );
    }

    setFilteredEmployees(filtered);
  }, [selectedStore, selectedRole, searchTerm, employees]);

  useEffect(() => {
    fetchEmployeesData();
  }, [fetchEmployeesData]);

  const handleCreateEmployee = () => {
    setFormMode('create');
    setEditingEmployee(null);
    setUserFormData({
      username: '',
      email: '',
      first_name: '',
      last_name: '',
      phone: '',
      phone2: '',
      address: '',
      password: '',
      password_confirm: '',
      user_type: 4
    });
    setEmployeeFormData({
      user_id: 0,
      hire_date: new Date().toISOString().split('T')[0],
      salary: '',
      emergency_contact: '',
      store: stores[0]?.id || 1,
      role: 3
    });
    setPhotoPreview(null);
    setFormError(null);
    setShowForm(true);
  };

  const handleEditEmployee = (employee: Employee) => {
    setFormMode('edit');
    setEditingEmployee(employee);
    
    setUserUpdateData({
      first_name: employee.user.first_name || '',
      last_name: employee.user.last_name || '',
      phone: employee.user.phone || '',
      phone2: employee.user.phone2 || '',
      address: employee.user.address || ''
    });
    
    setEmployeeFormData({
      user_id: employee.user.id,
      hire_date: formatDateForInput(employee.hire_date),
      salary: employee.salary,
      emergency_contact: employee.emergency_contact,
      store: employee.store,
      role: employee.role
    });
    
    if (employee.photo) {
      setPhotoPreview(employee.photo);
    } else {
      setPhotoPreview(null);
    }
    
    setFormError(null);
    setShowForm(true);
  };

  const handleTracking = () => {
    alert('Fonctionnalité TRACKING - Ouverture du panneau de suivi');
  };

  const handleRefresh = () => {
    fetchEmployeesData();
  };

  const handleDeleteEmployee = async (employeeId: number) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet employé ?')) {
      try {
        await employeesService.deleteEmployee(employeeId);
        await fetchEmployeesData();
        alert('Employé supprimé avec succès');
      } catch (error) {
        console.error('Erreur suppression:', error);
        const errorMessage = handleApiError(error as ApiError, 'Erreur lors de la suppression de l\'employé');
        alert(errorMessage);
      }
    }
  };

  const handleUserFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setUserFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleUserUpdateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setUserUpdateData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleEmployeeFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEmployeeFormData(prev => ({
      ...prev,
      [name]: name === 'store' || name === 'role' ? parseInt(value) : value
    }));
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }
    
    setFormLoading(true);
    setFormError(null);

    try {
      if (formMode === 'create') {
        if (!userFormData.password) {
          setFormError('Le mot de passe est obligatoire pour la création');
          setFormLoading(false);
          return;
        }

        const createData: CreateEmployeeWithUserData = {
          userData: {
            username: userFormData.username,
            email: userFormData.email,
            first_name: userFormData.first_name,
            last_name: userFormData.last_name,
            phone: userFormData.phone,
            phone2: userFormData.phone2,
            address: userFormData.address,
            password: userFormData.password,
            password_confirm: userFormData.password,
            user_type: userFormData.user_type
          },
          employeeData: {
            hire_date: employeeFormData.hire_date,
            salary: employeeFormData.salary,
            emergency_contact: employeeFormData.emergency_contact,
            store: employeeFormData.store,
            role: employeeFormData.role,
            ...(photoPreview && { photo: photoPreview })
          }
        };

        await employeesService.createEmployeeWithUser(createData);
        
        await fetchEmployeesData();
        alert('Employé créé avec succès !');
        
      } else {
        if (!editingEmployee) return;

        const employeeUpdate: any = {};
        
        if (employeeFormData.hire_date !== editingEmployee.hire_date) {
          employeeUpdate.hire_date = employeeFormData.hire_date;
        }
        
        if (employeeFormData.salary !== editingEmployee.salary) {
          employeeUpdate.salary = employeeFormData.salary;
        }
        
        if (employeeFormData.emergency_contact !== editingEmployee.emergency_contact) {
          employeeUpdate.emergency_contact = employeeFormData.emergency_contact;
        }
        
        if (Number(employeeFormData.store) !== editingEmployee.store) {
          employeeUpdate.store = Number(employeeFormData.store);
        }
        
        if (Number(employeeFormData.role) !== editingEmployee.role) {
          employeeUpdate.role = Number(employeeFormData.role);
        }

        const userUpdate: any = {};
        if (userUpdateData.first_name !== editingEmployee.user.first_name) {
          userUpdate.first_name = userUpdateData.first_name;
        }
        if (userUpdateData.last_name !== editingEmployee.user.last_name) {
          userUpdate.last_name = userUpdateData.last_name;
        }
        if (userUpdateData.phone !== editingEmployee.user.phone) {
          userUpdate.phone = userUpdateData.phone;
        }
        if (userUpdateData.phone2 !== editingEmployee.user.phone2) {
          userUpdate.phone2 = userUpdateData.phone2;
        }
        if (userUpdateData.address !== editingEmployee.user.address) {
          userUpdate.address = userUpdateData.address;
        }

        await employeesService.updateEmployeeWithUserInfo(
          editingEmployee.id,
          employeeUpdate,
          userUpdate
        );

        await fetchEmployeesData();
        alert('Employé modifié avec succès !');
      }
      
      setShowForm(false);
      
    } catch (error: any) {
      console.error(`Erreur ${formMode} employé:`, error);
      setFormError(handleApiError(error, `Erreur lors de ${formMode === 'create' ? 'la création' : 'la modification'} de l'employé`));
    } finally {
      setFormLoading(false);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setFormError(null);
    setEditingEmployee(null);
    setPhotoPreview(null);
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

  const formatPhoneNumber = (phone: string) => {
    if (phone && phone.length === 10) {
      return phone.replace(/(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4 $5');
    }
    return phone || 'Non spécifié';
  };

  const getLastLogin = (lastLogin: string | null) => {
    if (!lastLogin) return 'Jamais';
    return formatDate(lastLogin);
  };

  const getActiveEmployeesCount = () => {
    return employees.filter(emp => {
      if (!emp.user.last_login) return false;
      const lastLoginDate = new Date(emp.user.last_login);
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      return lastLoginDate >= thirtyDaysAgo;
    }).length;
  };

  const getStoreName = (storeId: number) => {
    const store = stores.find(s => s.id === storeId);
    return store ? store.name : 'Boutique inconnue';
  };

  const getEmployeeFullName = (employee: Employee) => {
    return employee.full_name || `${employee.user.first_name} ${employee.user.last_name}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3"></div>
          <p className="text-gray-700 text-sm font-medium">Chargement des données...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-2 sm:p-4 lg:p-6">
      {/* En-tête avec titre et description - Responsive */}
      <div className="mb-4 sm:mb-6 lg:mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 truncate">
                Gestion des Employés
              </h1>
            </div>
            <p className="text-gray-600 text-sm sm:text-base truncate">
              Gérez les employés de vos différentes boutiques
            </p>
          </div>
          
          {/* Boutons d'action - Responsive */}
          <div className="flex flex-wrap gap-2 w-full sm:w-auto mt-3 sm:mt-0">
            <button
              onClick={handleCreateEmployee}
              className="flex items-center gap-2 bg-blue-600 text-white px-3 sm:px-4 py-2 rounded text-sm font-medium hover:bg-blue-700 transition-colors flex-1 sm:flex-none justify-center"
            >
              <PlusIcon className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline">Nouvel Employé</span>
              <span className="xs:hidden">Nouveau</span>
            </button>
            <button
              onClick={handleTracking}
              className="flex items-center gap-2 bg-green-600 text-white px-3 sm:px-4 py-2 rounded text-sm font-medium hover:bg-green-700 transition-colors flex-1 sm:flex-none justify-center"
            >
              <ChartIcon className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Tracking</span>
            </button>
            <button
              onClick={handleRefresh}
              className="flex items-center gap-2 bg-gray-600 text-white px-3 sm:px-4 py-2 rounded text-sm font-medium hover:bg-gray-700 transition-colors flex-1 sm:flex-none justify-center"
            >
              <RefreshIcon className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Actualiser</span>
            </button>
          </div>
        </div>
      </div>

      {/* Cartes Statistiques - Responsive */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 lg:gap-4 mb-4 sm:mb-6 lg:mb-8">
        {/* Total Employés */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 lg:p-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-gray-600 text-xs sm:text-sm font-medium truncate">Total Employés</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mt-1 truncate">{employees.length}</p>
            </div>
            <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0 ml-2">
              <UsersIcon className="text-blue-600 w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
            </div>
          </div>
        </div>

        {/* Employés Actifs */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 lg:p-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-gray-600 text-xs sm:text-sm font-medium truncate">Employés Actifs</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-bold text-green-600 mt-1 truncate">{getActiveEmployeesCount()}</p>
            </div>
            <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0 ml-2">
              <UserCheckIcon className="text-green-600 w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
            </div>
          </div>
        </div>

        {/* Boutiques */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 lg:p-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-gray-600 text-xs sm:text-sm font-medium truncate">Boutiques</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-bold text-purple-600 mt-1 truncate">{stores.length}</p>
            </div>
            <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0 ml-2">
              <StoreIcon className="text-purple-600 w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
            </div>
          </div>
        </div>

        {/* Rôles */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 lg:p-6">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-gray-600 text-xs sm:text-sm font-medium truncate">Rôles</p>
              <p className="text-lg sm:text-xl lg:text-2xl font-bold text-orange-600 mt-1 truncate">{roles.length}</p>
            </div>
            <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 bg-orange-100 rounded-lg flex items-center justify-center flex-shrink-0 ml-2">
              <UserTagIcon className="text-orange-600 w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Barre de Filtres - Responsive */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-4 mb-4 sm:mb-6">
        <div className="flex flex-col lg:flex-row gap-3 sm:gap-4">
          {/* Recherche */}
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-medium text-gray-700 mb-2">Rechercher</h3>
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-3 h-3 sm:w-4 sm:h-4" />
              <input
                type="text"
                placeholder="Nom, téléphone, adresse, rôle..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border border-gray-300 rounded pl-8 sm:pl-10 pr-3 sm:pr-4 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Boutiques */}
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-medium text-gray-700 mb-2">Boutiques</h3>
            <select
              value={selectedStore}
              onChange={(e) => setSelectedStore(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">Toutes les boutiques</option>
              {stores.map(store => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>
          </div>

          {/* Rôles */}
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-medium text-gray-700 mb-2">Rôle</h3>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">Tous les rôles</option>
              {roles.map(role => (
                <option key={role.id} value={role.name}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Message d'erreur global */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded p-3 sm:p-4 mb-4 sm:mb-6">
          <p className="text-red-800 text-xs sm:text-sm">{error}</p>
        </div>
      )}

      {/* Tableau des employés - Responsive */}
      <div className="bg-white rounded border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          {/* Version Desktop */}
          <table className="w-full hidden lg:table">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200">
                  EMPLOYÉ
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200">
                  CONTACT
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200">
                  RÔLE & BOUTIQUE
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200">
                  PROFESSIONNEL
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-200">
                  STATUT
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ACTIONS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredEmployees.map((employee) => (
                <tr key={employee.id} className="hover:bg-gray-50">
                  {/* EMPLOYÉ avec photo */}
                  <td className="px-4 py-4 border-r border-gray-200">
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={employee.photo}
                        firstName={employee.user.first_name}
                        lastName={employee.user.last_name}
                        alt={getEmployeeFullName(employee)}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="font-medium text-gray-900 truncate">
                          {getEmployeeFullName(employee)}
                        </div>
                        <div className="text-sm text-gray-500 truncate">
                          {employee.user.username}
                        </div>
                        <div className="text-xs text-gray-400 truncate">
                          {employee.user.email}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* CONTACT */}
                  <td className="px-4 py-4 border-r border-gray-200">
                    <div className="space-y-1">
                      <div className="text-sm text-gray-900 truncate">
                        {formatPhoneNumber(employee.user.phone)}
                      </div>
                      <div className="text-sm text-gray-500 truncate">
                        {employee.user.phone2 ? formatPhoneNumber(employee.user.phone2) : ''}
                      </div>
                      <div className="text-xs text-gray-400 truncate">
                        {employee.user.address}
                      </div>
                    </div>
                  </td>

                  {/* RÔLE & BOUTIQUE */}
                  <td className="px-4 py-4 border-r border-gray-200">
                    <div className="space-y-2">
                      <div className="font-medium text-gray-900 truncate">
                        {employee.role_name}
                      </div>
                      <div className="text-sm text-gray-600 truncate flex items-center gap-1">
                        <StoreIcon className="w-3 h-3 text-gray-400" />
                        {getStoreName(employee.store)}
                      </div>
                    </div>
                  </td>

                  {/* PROFESSIONNEL */}
                  <td className="px-4 py-4 border-r border-gray-200">
                    <div className="space-y-1">
                      <div className="text-sm">
                        <span className="text-gray-600">Embauche: </span>
                        <span className="text-gray-900">{formatDate(employee.hire_date)}</span>
                      </div>
                      <div className="text-sm">
                        <span className="text-gray-600">Salaire: </span>
                        <span className="text-gray-900">{parseFloat(employee.salary).toLocaleString('fr-FR')} €</span>
                      </div>
                      <div className="text-sm">
                        <span className="text-gray-600">Urgence: </span>
                        <span className="text-gray-900 truncate">{formatPhoneNumber(employee.emergency_contact)}</span>
                      </div>
                    </div>
                  </td>

                  {/* STATUT */}
                  <td className="px-4 py-4 border-r border-gray-200">
                    <div className="space-y-1">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        employee.is_active 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {employee.is_active ? 'Actif' : 'Inactif'}
                      </span>
                      <div className="text-xs text-gray-500 truncate">
                        Dernière connexion: {getLastLogin(employee.user.last_login)}
                      </div>
                    </div>
                  </td>

                  {/* ACTIONS */}
                  <td className="px-4 py-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEditEmployee(employee)}
                        className="text-blue-600 hover:text-blue-900 transition-colors p-1"
                        title="Modifier"
                      >
                        <EditIcon />
                      </button>
                      <button
                        onClick={() => handleDeleteEmployee(employee.id)}
                        className="text-red-600 hover:text-red-900 transition-colors p-1"
                        title="Supprimer"
                      >
                        <DeleteIcon />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Version Mobile/Tablette */}
          <div className="lg:hidden">
            {filteredEmployees.map((employee) => (
              <div key={employee.id} className="border-b border-gray-200 p-4 hover:bg-gray-50">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <Avatar
                      src={employee.photo}
                      firstName={employee.user.first_name}
                      lastName={employee.user.last_name}
                      alt={getEmployeeFullName(employee)}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-gray-900 truncate">
                        {getEmployeeFullName(employee)}
                      </div>
                      <div className="text-sm text-gray-500 truncate">
                        {employee.user.email}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1 ml-2">
                    <button
                      onClick={() => handleEditEmployee(employee)}
                      className="text-blue-600 hover:text-blue-900 transition-colors p-1"
                      title="Modifier"
                    >
                      <EditIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteEmployee(employee.id)}
                      className="text-red-600 hover:text-red-900 transition-colors p-1"
                      title="Supprimer"
                    >
                      <DeleteIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Téléphone:</span>
                    <span className="text-gray-900">{formatPhoneNumber(employee.user.phone)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Rôle:</span>
                    <span className="text-gray-900">{employee.role_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Boutique:</span>
                    <span className="text-gray-900">{getStoreName(employee.store)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Salaire:</span>
                    <span className="text-gray-900">{parseFloat(employee.salary).toLocaleString('fr-FR')} €</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Statut:</span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      employee.is_active 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {employee.is_active ? 'Actif' : 'Inactif'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Dernière connexion:</span>
                    <span className="text-gray-900 text-xs">{getLastLogin(employee.user.last_login)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Aucun employé trouvé */}
        {filteredEmployees.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500 text-sm">Aucun employé trouvé</p>
          </div>
        )}
      </div>

      {/* MODAL FORMULAIRE avec sélection de boutique - Responsive */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-2 sm:p-4 z-50">
          <div className="bg-white rounded shadow-xl w-full max-w-2xl max-h-[95vh] overflow-y-auto mx-2 sm:mx-0">
            <div className="p-4 sm:p-6">
              <div className="flex justify-between items-center mb-4 sm:mb-6">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                  {formMode === 'create' ? 'Créer un nouvel employé' : `Modifier l'employé`}
                </h2>
                <button
                  onClick={handleCancel}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <CloseIcon />
                </button>
              </div>

              {formError && (
                <div className="bg-red-50 border border-red-200 rounded p-3 sm:p-4 mb-4 sm:mb-6">
                  <p className="text-red-800 whitespace-pre-line text-xs sm:text-sm">{formError}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
                {/* PHOTO DE PROFIL */}
                <div>
                  <h3 className="text-base font-semibold text-gray-900 mb-3 sm:mb-4">Photo de profil</h3>
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="flex-shrink-0">
                      <Avatar
                        src={photoPreview}
                        firstName={formMode === 'create' ? userFormData.first_name : userUpdateData.first_name}
                        lastName={formMode === 'create' ? userFormData.last_name : userUpdateData.last_name}
                        size="lg"
                        className="border-2 border-gray-300"
                      />
                    </div>
                    <div className="flex-1 w-full">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Choisir une photo
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoChange}
                        className="w-full text-xs sm:text-sm text-gray-500 file:mr-2 sm:file:mr-4 file:py-2 file:px-3 sm:file:px-4 file:rounded file:border-0 file:text-xs sm:file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        PNG, JPG, JPEG jusqu'à 5MB
                      </p>
                    </div>
                  </div>
                </div>

                {/* INFORMATIONS PERSONNELLES */}
                <div>
                  <h3 className="text-base font-semibold text-gray-900 mb-3 sm:mb-4">Informations personnelles</h3>
                  <div className="grid grid-cols-1 gap-3 sm:gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Prénom *
                        </label>
                        <input
                          type="text"
                          name="first_name"
                          value={formMode === 'create' ? userFormData.first_name : userUpdateData.first_name}
                          onChange={formMode === 'create' ? handleUserFormChange : handleUserUpdateChange}
                          required
                          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Nom *
                        </label>
                        <input
                          type="text"
                          name="last_name"
                          value={formMode === 'create' ? userFormData.last_name : userUpdateData.last_name}
                          onChange={formMode === 'create' ? handleUserFormChange : handleUserUpdateChange}
                          required
                          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                    </div>
                    
                    {formMode === 'create' && (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Nom d'utilisateur *
                            </label>
                            <input
                              type="text"
                              name="username"
                              value={userFormData.username}
                              onChange={handleUserFormChange}
                              required
                              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Email *
                            </label>
                            <input
                              type="email"
                              name="email"
                              value={userFormData.email}
                              onChange={handleUserFormChange}
                              required
                              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Mot de passe *
                            </label>
                            <input
                              type="password"
                              name="password"
                              value={userFormData.password}
                              onChange={handleUserFormChange}
                              required
                              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Confirmer le mot de passe *
                            </label>
                            <input
                              type="password"
                              name="password_confirm"
                              value={userFormData.password_confirm}
                              onChange={handleUserFormChange}
                              required
                              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Téléphone principal *
                        </label>
                        <input
                          type="tel"
                          name="phone"
                          value={formMode === 'create' ? userFormData.phone : userUpdateData.phone}
                          onChange={formMode === 'create' ? handleUserFormChange : handleUserUpdateChange}
                          required
                          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Téléphone secondaire
                        </label>
                        <input
                          type="tel"
                          name="phone2"
                          value={formMode === 'create' ? userFormData.phone2 : userUpdateData.phone2}
                          onChange={formMode === 'create' ? handleUserFormChange : handleUserUpdateChange}
                          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Adresse *
                      </label>
                      <input
                        type="text"
                        name="address"
                        value={formMode === 'create' ? userFormData.address : userUpdateData.address}
                        onChange={formMode === 'create' ? handleUserFormChange : handleUserUpdateChange}
                        required
                        className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* INFORMATIONS PROFESSIONNELLES */}
                <div>
                  <h3 className="text-base font-semibold text-gray-900 mb-3 sm:mb-4">Informations professionnelles</h3>
                  <div className="grid grid-cols-1 gap-3 sm:gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Date d'embauche *
                        </label>
                        <input
                          type="date"
                          name="hire_date"
                          value={employeeFormData.hire_date}
                          onChange={handleEmployeeFormChange}
                          required
                          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Salaire (€) *
                        </label>
                        <input
                          type="number"
                          name="salary"
                          value={employeeFormData.salary}
                          onChange={handleEmployeeFormChange}
                          required
                          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      {/* BOUTIQUE */}
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Boutique *
                        </label>
                        <select
                          name="store"
                          value={employeeFormData.store}
                          onChange={handleEmployeeFormChange}
                          required
                          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="">Sélectionnez une boutique</option>
                          {stores.map(store => (
                            <option key={`store-${store.id}`} value={store.id}>
                              {store.name}
                            </option>
                          ))}
                        </select>
                        {stores.length === 0 && (
                          <p className="text-xs text-red-500 mt-1">
                            Aucune boutique disponible. Veuillez d'abord créer une boutique.
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Rôle *
                        </label>
                        <select
                          name="role"
                          value={employeeFormData.role}
                          onChange={handleEmployeeFormChange}
                          required
                          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                        >
                          {roles.map(role => (
                            <option key={`role-${role.id}`} value={role.id}>
                              {role.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Contact d'urgence *
                      </label>
                      <input
                        type="tel"
                        name="emergency_contact"
                        value={employeeFormData.emergency_contact}
                        onChange={handleEmployeeFormChange}
                        required
                        className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3 pt-4 sm:pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-3 sm:px-4 py-2 border border-gray-300 rounded text-gray-700 text-sm hover:bg-gray-50 transition-colors order-2 sm:order-1"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="px-3 sm:px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors order-1 sm:order-2"
                  >
                    {formLoading ? (
                      <span className="flex items-center gap-2 justify-center">
                        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                        {formMode === 'create' ? 'Création...' : 'Modification...'}
                      </span>
                    ) : (
                      formMode === 'create' ? 'Créer l\'employé' : 'Modifier l\'employé'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Employees;