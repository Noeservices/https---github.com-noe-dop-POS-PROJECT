// src/services/EmployeesService.ts
import { api } from './api';

export interface User {
  [x: string]: any;
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  user_type: number;
  user_type_name: string;
  phone: string;
  phone2: string;
  address: string;
  is_active: boolean;
  is_staff: boolean;
  is_superuser: boolean;
  date_joined: string;
  last_login: string | null;
  updated_at: string;
}

export interface Employee {
  id: number;
  user: User;
  full_name: string;
  hire_date: string;
  salary: string;
  emergency_contact: string;
  is_active: boolean;
  store: number;
  store_name: string;
  department: number | null;
  department_name?: string;
  role: number;
  role_name: string;
  photo: string | null;
}

// Interface pour la création d'employé
export interface CreateEmployeeData {
  user_id: number;
  hire_date: string;
  salary: string;
  emergency_contact: string;
  store: number;
  department?: number;
  role: number;
  photo?: string | null;
}

// Interface pour la création combinée utilisateur + employé
export interface CreateEmployeeWithUserData {
  userData: {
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
  };
  employeeData: Omit<CreateEmployeeData, 'user_id'>;
}

// Interface pour les réponses API
interface ApiUserResponse {
  id?: number;
  data?: { id?: number };
  user?: { id?: number };
  [key: string]: any;
}

interface ApiEmployeeResponse {
  id: number;
  user: User;
  full_name: string;
  hire_date: string;
  salary: string;
  emergency_contact: string;
  is_active: boolean;
  store: number;
  store_name: string;
  department: number | null;
  role: number;
  role_name: string;
  photo: string | null;
}

class EmployeesService {
  /**
   * Récupérer tous les employés
   */
  async getEmployees(): Promise<Employee[]> {
    try {
      console.log('👥 Chargement de tous les employés...');
      const response = await api.get<Employee[]>('/employees/');
      console.log('✅ Employés chargés:', response.length);
      return response;
    } catch (error) {
      console.error('❌ Erreur lors du chargement des employés:', error);
      throw error;
    }
  }

  /**
   * Récupérer un employé par son ID
   */
  async getEmployeeById(id: number): Promise<Employee> {
    try {
      console.log(`👥 Chargement de l'employé ${id}...`);
      const response = await api.get<Employee>(`/employees/${id}/`);
      return response;
    } catch (error) {
      console.error(`❌ Erreur lors du chargement de l'employé ${id}:`, error);
      throw error;
    }
  }

  /**
   * Créer un nouvel employé
   */
  async createEmployee(employeeData: CreateEmployeeData): Promise<Employee> {
    try {
      console.log('👥 Création d\'un nouvel employé...', employeeData);
      
      // Préparer les données pour l'API - RESPECTER LA STRUCTURE DU SERIALIZER
      const dataToSend = {
        user_id: Number(employeeData.user_id),
        hire_date: employeeData.hire_date,
        salary: employeeData.salary,
        emergency_contact: employeeData.emergency_contact,
        store: Number(employeeData.store),
        role: Number(employeeData.role),
        // Champs optionnels
        ...(employeeData.department && { department: Number(employeeData.department) }),
        ...(employeeData.photo && { photo: employeeData.photo })
      };
      
      console.log('📤 Données envoyées à /employees/:', dataToSend);
      const response = await api.post<Employee>('/employees/', dataToSend);
      console.log('✅ Employé créé avec succès:', response);
      return response;
    } catch (error: any) {
      console.error('❌ Erreur lors de la création de l\'employé:', error);
      if (error.response?.data) {
        console.error('🔍 Détails de l\'erreur employé:', error.response.data);
      }
      throw error;
    }
  }

  /**
   * Créer un utilisateur puis un employé - VERSION CORRIGÉE AVEC BON TYPAGE
   */
  async createEmployeeWithUser(data: CreateEmployeeWithUserData): Promise<Employee> {
    try {
      console.log('👥🆕 Création d\'un employé avec nouvel utilisateur...');
      
      // 1. Créer l'utilisateur
      const userData = {
        username: data.userData.username,
        email: data.userData.email,
        first_name: data.userData.first_name,
        last_name: data.userData.last_name,
        phone: data.userData.phone,
        phone2: data.userData.phone2 || '',
        address: data.userData.address,
        password: data.userData.password,
        password_confirm: data.userData.password_confirm,
        user_type: data.userData.user_type
      };

      console.log('1. Création de l\'utilisateur avec données:', {
        ...userData,
        password: '***',
        password_confirm: '***'
      });
      
      const userResponse = await api.post<ApiUserResponse>('/auth/register/', userData);
      
      console.log('🔍 RÉPONSE UTILISATEUR COMPLÈTE:', userResponse);
      
      let userId: number;
      
      // CORRECTION : Gestion robuste avec bon typage
      if (userResponse && typeof userResponse === 'object') {
        // Cas 1: Réponse directe {id: number, ...}
        if ('id' in userResponse && typeof userResponse.id === 'number') {
          userId = userResponse.id;
        } 
        // Cas 2: Réponse avec wrapper data {data: {id: number, ...}}
        else if ('data' in userResponse && userResponse.data && typeof userResponse.data === 'object' && 'id' in userResponse.data && typeof userResponse.data.id === 'number') {
          userId = userResponse.data.id;
        }
        // Cas 3: Réponse avec wrapper user {user: {id: number, ...}}
        else if ('user' in userResponse && userResponse.user && typeof userResponse.user === 'object' && 'id' in userResponse.user && typeof userResponse.user.id === 'number') {
          userId = userResponse.user.id;
        }
        // Cas 4: Autre structure - chercher récursivement un ID
        else {
          const findIdInObject = (obj: any): number | null => {
            if (!obj || typeof obj !== 'object') return null;
            if (obj.id && typeof obj.id === 'number') return obj.id;
            
            for (const key in obj) {
              if (obj.hasOwnProperty(key)) {
                const found = findIdInObject(obj[key]);
                if (found) return found;
              }
            }
            return null;
          };
          
          const foundId = findIdInObject(userResponse);
          if (foundId) {
            userId = foundId;
            console.log('🔍 ID trouvé récursivement:', userId);
          } else {
            console.error('❌ Aucun ID trouvé dans la réponse:', userResponse);
            throw new Error('ID utilisateur non trouvé dans la réponse de création');
          }
        }
      } else {
        console.error('❌ Réponse utilisateur invalide:', userResponse);
        throw new Error('Réponse de création d\'utilisateur invalide');
      }
      
      console.log('✅ Utilisateur créé avec ID:', userId);

      // 2. Créer l'employé avec les données formatées
      const employeeData = {
        user_id: userId,
        hire_date: data.employeeData.hire_date,
        salary: data.employeeData.salary,
        emergency_contact: data.employeeData.emergency_contact,
        store: data.employeeData.store,
        role: data.employeeData.role,
        ...(data.employeeData.department && { department: data.employeeData.department }),
        ...(data.employeeData.photo && { photo: data.employeeData.photo })
      };

      console.log('2. Création de l\'employé avec données:', employeeData);
      
      const employeeResponse = await api.post<ApiEmployeeResponse>('/employees/', employeeData);
      
      console.log('🔍 RÉPONSE EMPLOYÉ COMPLÈTE:', employeeResponse);
      
      // Vérifier que l'employé a bien été créé
      if (!employeeResponse || !employeeResponse.id) {
        console.error('❌ Réponse employé invalide:', employeeResponse);
        throw new Error('Réponse de création d\'employé invalide - ID manquant');
      }
      
      // Convertir la réponse en Employee
      const employee: Employee = {
        id: employeeResponse.id,
        user: employeeResponse.user,
        full_name: employeeResponse.full_name,
        hire_date: employeeResponse.hire_date,
        salary: employeeResponse.salary,
        emergency_contact: employeeResponse.emergency_contact,
        is_active: employeeResponse.is_active,
        store: employeeResponse.store,
        store_name: employeeResponse.store_name,
        department: employeeResponse.department,
        role: employeeResponse.role,
        role_name: employeeResponse.role_name,
        photo: employeeResponse.photo
      };
      
      console.log('✅ Employé créé avec succès, ID:', employee.id);
      return employee;
      
    } catch (error: any) {
      console.error('❌ Erreur lors de la création de l\'employé avec utilisateur:', error);
      
      // Log détaillé pour debugging
      if (error.response?.data) {
        console.error('📋 Détails de l\'erreur API:', {
          status: error.response.status,
          data: error.response.data
        });
      }
      
      throw error;
    }
  }

  /**
   * Mettre à jour un employé
   */
  async updateEmployee(id: number, employeeData: any): Promise<Employee> {
    try {
      console.log(`👥 Mise à jour de l'employé ${id}...`, employeeData);
      
      const dataToSend: any = {};
      
      // Traiter les données employé
      Object.keys(employeeData).forEach(key => {
        if (employeeData[key] !== undefined && employeeData[key] !== null) {
          if (key === 'user_id' || key === 'store' || key === 'role' || key === 'department') {
            dataToSend[key] = Number(employeeData[key]);
          } else {
            dataToSend[key] = employeeData[key];
          }
        }
      });
      
      console.log('📤 Données de mise à jour envoyées (PATCH):', dataToSend);
      
      const response = await api.patch<Employee>(`/employees/${id}/`, dataToSend);
      console.log('✅ Employé mis à jour avec succès');
      return response;
    } catch (error) {
      console.error(`❌ Erreur lors de la mise à jour de l'employé ${id}:`, error);
      throw error;
    }
  }

  /**
   * Mettre à jour un utilisateur
   */
  async updateUser(userId: number, userData: any): Promise<User> {
    try {
      console.log(`👤 Mise à jour de l'utilisateur ${userId}...`, userData);
      
      const dataToSend: any = {};
      
      Object.keys(userData).forEach(key => {
        if (userData[key] !== undefined && userData[key] !== null) {
          dataToSend[key] = userData[key];
        }
      });
      
      console.log('📤 Données utilisateur envoyées (PATCH):', dataToSend);
      
      const response = await api.patch<User>(`/users/${userId}/`, dataToSend);
      console.log('✅ Utilisateur mis à jour avec succès');
      return response;
    } catch (error) {
      console.error(`❌ Erreur lors de la mise à jour de l'utilisateur ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Mettre à jour un employé et son utilisateur en une seule opération
   */
  async updateEmployeeWithUserInfo(employeeId: number, employeeUpdate: any, userUpdate: any): Promise<Employee> {
    try {
      console.log(`👥🔄 Mise à jour complète employé ${employeeId} avec utilisateur...`);
      
      // 1. Mettre à jour l'utilisateur si des données sont fournies
      if (userUpdate && Object.keys(userUpdate).length > 0) {
        console.log('1. Mise à jour des données utilisateur...', userUpdate);
        await this.updateUser(employeeId, userUpdate);
      }
      
      // 2. Mettre à jour l'employé si des données sont fournies
      if (employeeUpdate && Object.keys(employeeUpdate).length > 0) {
        console.log('2. Mise à jour des données employé...', employeeUpdate);
        const updatedEmployee = await this.updateEmployee(employeeId, employeeUpdate);
        console.log('✅ Mise à jour complète terminée');
        return updatedEmployee;
      }
      
      // 3. Si seulement l'utilisateur a été mis à jour, rafraîchir les données
      console.log('2. Rafraîchissement des données employé...');
      const updatedEmployee = await this.getEmployeeById(employeeId);
      console.log('✅ Mise à jour complète terminée');
      return updatedEmployee;
    } catch (error) {
      console.error(`❌ Erreur lors de la mise à jour complète de l'employé ${employeeId}:`, error);
      throw error;
    }
  }

  /**
   * Supprimer un employé
   */
  async deleteEmployee(id: number): Promise<void> {
    try {
      console.log(`👥 Suppression de l'employé ${id}...`);
      await api.delete(`/employees/${id}/`);
      console.log('✅ Employé supprimé avec succès');
    } catch (error) {
      console.error(`❌ Erreur lors de la suppression de l'employé ${id}:`, error);
      throw error;
    }
  }

  /**
   * Récupérer les employés par boutique
   */
  async getEmployeesByStore(storeId: number): Promise<Employee[]> {
    try {
      console.log(`👥 Chargement des employés de la boutique ${storeId}...`);
      const response = await api.get<Employee[]>(`/employees/?store=${storeId}`);
      return response;
    } catch (error) {
      console.error(`❌ Erreur lors du chargement des employés de la boutique ${storeId}:`, error);
      throw error;
    }
  }

  /**
   * Rechercher des employés
   */
  async searchEmployees(query: string): Promise<Employee[]> {
    try {
      console.log(`🔍 Recherche d'employés: "${query}"`);
      const response = await api.get<Employee[]>(`/employees/?search=${encodeURIComponent(query)}`);
      return response;
    } catch (error) {
      console.error('❌ Erreur lors de la recherche d\'employés:', error);
      throw error;
    }
  }

  /**
   * Récupérer les rôles disponibles
   */
  async getEmployeeRoles(): Promise<{id: number, name: string}[]> {
    try {
      console.log('👥 Chargement des rôles employés...');
      const response = await api.get<any[]>('/employee-roles/');
      return response.map(role => ({
        id: role.id,
        name: role.name
      }));
    } catch (error) {
      console.error('❌ Erreur lors du chargement des rôles employés:', error);
      // Retourner des rôles par défaut basés sur vos données
      return [
        { id: 1, name: 'Propriétaire' },
        { id: 2, name: 'Gérant' },
        { id: 3, name: 'Employé' }
      ];
    }
  }

  /**
   * Activer/désactiver un employé
   */
  async toggleEmployeeStatus(id: number, isActive: boolean): Promise<Employee> {
    try {
      console.log(`👥 ${isActive ? 'Activation' : 'Désactivation'} de l'employé ${id}...`);
      const response = await api.patch<Employee>(`/employees/${id}/`, {
        is_active: isActive
      });
      console.log(`✅ Employé ${isActive ? 'activé' : 'désactivé'} avec succès`);
      return response;
    } catch (error) {
      console.error(`❌ Erreur lors de la ${isActive ? 'activation' : 'désactivation'} de l'employé ${id}:`, error);
      throw error;
    }
  }
}

export const employeesService = new EmployeesService();
export default employeesService;