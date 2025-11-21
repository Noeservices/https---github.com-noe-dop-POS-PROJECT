import React, { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '@hooks/useAuth';
import { ROUTES } from '@constants/routes';

export const Login: React.FC = () => {
  const { login, isAuthenticated, loading, error, clearError } = useAuth();
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState('');

  // Effacer les erreurs au montage du composant
  useEffect(() => {
    clearError();
  }, [clearError]);

  // Gérer les erreurs d'authentification
  useEffect(() => {
    if (error) {
      if (error.includes('401') || error.includes('Unauthorized')) {
        setFormError("⚠️ Nom d'utilisateur ou mot de passe incorrect");
      } else {
        setFormError('⚠️ Une erreur est survenue sur le serveur');
      }
    }
  }, [error]);

  // Rediriger si déjà authentifié
  if (isAuthenticated) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  // Gérer la soumission du formulaire
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setFormError('');

    // Validation des champs
    if (!credentials.username.trim() || !credentials.password.trim()) {
      setFormError('⚠️ Veuillez remplir tous les champs');
      setIsLoading(false);
      return;
    }

    try {
      await login({
        username: credentials.username.trim(),
        password: credentials.password,
      });
    } catch (err: any) {
      const errorMessage = err?.message || 'Une erreur est survenue sur le serveur';
      if (errorMessage.includes('401') || errorMessage.includes('Unauthorized')) {
        setFormError("⚠️ Nom d'utilisateur ou mot de passe incorrect");
      } else {
        setFormError(`⚠️ ${errorMessage}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // État de chargement
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <p className="text-gray-600">Chargement...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
      
      {/* Carte principale - Largeur élargie */}
      <div className="bg-white shadow-2xl rounded-2xl p-8 sm:p-10 border border-gray-200 w-full max-w-xl">
        
        {/* En-tête avec logo et titre */}
        <div className="flex items-center justify-center mb-6">
          <img src="/logo.png" alt="Logo" className="w-12 h-12 mr-3" />
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 text-center">
            🏪 NSP POS PRO
          </h1>
        </div>

        {/* Affichage des erreurs - MÊME STYLE POUR TOUTES LES ERREURS */}
        {formError && (
          <div className="bg-red-50 border border-red-300 rounded-md text-center text-red-700 py-2 mb-4">
            {formError}
          </div>
        )}

        {/* Formulaire de connexion */}
        <form onSubmit={handleSubmit}>
          <table className="w-full border border-gray-300 rounded-lg overflow-hidden">
            <tbody>
              
              {/* Titre du formulaire */}
              <tr className="border-b border-gray-300 bg-gray-50">
                <td colSpan={2} className="text-center text-lg font-semibold text-gray-700 py-3">
                  Login
                </td>
              </tr>

              {/* Champ nom d'utilisateur */}
              <tr className="hover:bg-gray-50 transition">
                <td className="text-right font-medium text-gray-700 px-4 py-3 w-2/5 border-r border-gray-200 align-top">
                  Nom d'utilisateur :
                </td>
                <td className="px-4 py-3">
                  <input
                    type="text"
                    value={credentials.username}
                    onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-[#639dc6] outline-none"
                    placeholder="Username"
                    required
                    disabled={isLoading}
                  />
                </td>
              </tr>

              {/* Champ mot de passe */}
              <tr className="hover:bg-gray-50 transition">
                <td className="text-right font-medium text-gray-700 px-4 py-3 border-r border-gray-200 align-top">
                  Mot de passe :
                </td>
                <td className="px-4 py-3">
                  <input
                    type="password"
                    value={credentials.password}
                    onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-[#639dc6] outline-none"
                    placeholder="password"
                    required
                    disabled={isLoading}
                  />
                </td>
              </tr>

              {/* Bouton de connexion */}
              <tr>
                <td colSpan={2} className="text-center py-4">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`w-3/4 bg-[#639dc6] text-white font-semibold py-2 rounded-md transition-all hover:bg-[#4a7ca5] ${
                      isLoading ? 'opacity-70 cursor-not-allowed' : ''
                    }`}
                  >
                    {isLoading ? 'Connexion...' : 'Sign In'}
                  </button>
                </td>
              </tr>
              
            </tbody>
          </table>
        </form>

        {/* Liens supplémentaires */}
        <div className="space-y-4 mt-6">
          
          {/* Lien mot de passe oublié */}
          <div className="text-center">
            <Link 
              to={ROUTES.FORGOT_PASSWORD} 
              className="text-[#639dc6] hover:text-[#4a7ca5] text-sm font-medium transition-colors"
            >
              Forget password ?
            </Link>
          </div>

          {/* Lien création de compte */}
          <div className="text-center pt-4 border-t border-gray-200">
            <p className="text-sm text-gray-600">
               Don't hvae an account?{' '}
              <Link 
                to={ROUTES.REGISTER} 
                className="text-[#639dc6] hover:text-[#4a7ca5] font-medium transition-colors"
              >
               sign Up
              </Link>
            </p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Login;