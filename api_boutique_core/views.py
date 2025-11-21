from rest_framework import viewsets, status, filters, generics
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAdminUser
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend
from django.db import transaction
from django.utils import timezone
from django.db.models import Q, Sum, Count, Avg, F
from django.db.models.functions import Coalesce
from datetime import timedelta
import json
from django.http import HttpResponse
import csv
from datetime import datetime

# Import des modèles
from .models import (
    User, UserType, Owner, Shareholder, Customer, Address, Currency,
    StoreType, StoreNetwork, Store, StoreOwnership, StoreShareholder, Department,
    EmployeeRole, Employee, Session, ActivityLog, SousService,
    TypeCard, Card, CardTransaction, LoyaltyProgram, LoyaltyReward,
    Supplier, Supply, RetailSupply,
    ProductCategory, ProductBrand, Product, ProductVariant,
    Warehouse, Batch, Stock, ReorderRule, StockMovement, StockMovementItem,
    InventoryCount, InventoryCountItem, StoreProduct, StoreProductVariant,
    CashRegister, CashRegisterSession, CashTransaction,
    PaymentMethod, SaleStatus, Sale, SalePayment, SaleItem,
    DeliveryAddress, DeliveryVehicle, DeliveryRoute, Delivery, DeliverySchedule,
    ReturnReason, ProductReturn, ReturnItem, Refund, ReturnedProduct,
    Transaction, MobileMoney, Unite, WithdrawalCode,
    Promotion, Campaign,
    ExpenseCategory, Expense, TaxRate, AccountingPeriod, GeneralLedger, FinancialReport,
    KPI, KPIMeasurement, Dashboard,
    SecurityIncident, DataBackup, MaintenanceTask, SupportTicket, ErrorReport
)

# Import de tous les sérialiseurs
from .serializers import *

# =============================================================================
# VUES D'AUTHENTIFICATION
# =============================================================================

class RegisterView(generics.CreateAPIView):
    """
    Vue pour l'inscription des utilisateurs
    """
    serializer_class = UserSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Créer l'utilisateur
        user = serializer.save()
        
        # Réponse de succès
        return Response({
            "message": "Utilisateur créé avec succès",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "first_name": user.first_name,
                "last_name": user.last_name,
                "full_name": user.get_full_name()
            }
        }, status=status.HTTP_201_CREATED)


class CheckUsernameView(APIView):
    """
    Vérifie si un nom d'utilisateur est disponible
    """
    permission_classes = [AllowAny]
    
    def get(self, request, username):
        # Vérifier si le nom d'utilisateur existe déjà
        username_exists = User.objects.filter(username__iexact=username).exists()
        
        # Validation basique
        if len(username) < 3:
            return Response({
                'available': False,
                'message': 'Le nom d\'utilisateur doit contenir au moins 3 caractères'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Vérifier les caractères autorisés
        if not all(c.isalnum() or c in ['_', '-'] for c in username):
            return Response({
                'available': False,
                'message': 'Le nom d\'utilisateur ne peut contenir que des lettres, chiffres, underscores et tirets'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        return Response({
            'available': not username_exists,
            'message': 'Nom d\'utilisateur disponible' if not username_exists else 'Ce nom d\'utilisateur est déjà pris'
        })


# =============================================================================
# VIEWSETS DE BASE
# =============================================================================

class BaseAuditViewSet(viewsets.ModelViewSet):
    """ViewSet de base avec gestion d'audit"""
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    
    def perform_create(self, serializer):
        serializer.save(
            created_by=self.request.user if self.request.user.is_authenticated else None,
            updated_by=self.request.user if self.request.user.is_authenticated else None
        )
    
    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user if self.request.user.is_authenticated else None)


# =============================================================================
# UTILISATEURS ET AUTHENTIFICATION
# =============================================================================

class UserTypeViewSet(viewsets.ModelViewSet):
    queryset = UserType.objects.all()
    serializer_class = UserTypeSerializer
    permission_classes = [AllowAny]

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.select_related('user_type')
    serializer_class = UserSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['user_type', 'is_active', 'is_staff']
    search_fields = ['username', 'first_name', 'last_name', 'email', 'phone']
    ordering_fields = ['date_joined', 'last_login']
    
    @action(detail=False, methods=['get'])
    def profile(self, request):
        """Obtenir le profil de l'utilisateur connecté"""
        if not request.user.is_authenticated:
            return Response({'error': 'Non authentifié'}, status=status.HTTP_401_UNAUTHORIZED)
        serializer = self.get_serializer(request.user)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def activate(self, request, pk=None):
        """Activer/désactiver un utilisateur"""
        if not request.user.is_authenticated:
            return Response({'error': 'Non authentifié'}, status=status.HTTP_401_UNAUTHORIZED)
        user = self.get_object()
        user.is_active = not user.is_active
        user.save()
        
        serializer = self.get_serializer(user)
        return Response(serializer.data)

class OwnerViewSet(viewsets.ModelViewSet):
    queryset = Owner.objects.select_related('user')
    permission_classes = [AllowAny]
    
    def get_serializer_class(self):
        if self.action == 'create':
            return OwnerCreateSerializer
        return OwnerSerializer

class ShareholderViewSet(viewsets.ModelViewSet):
    queryset = Shareholder.objects.select_related('user')
    permission_classes = [AllowAny]
    filterset_fields = ['investment_amount']
    search_fields = ['user__first_name', 'user__last_name']
    
    def get_serializer_class(self):
        if self.action == 'create':
            return ShareholderCreateSerializer
        return ShareholderSerializer

class CustomerViewSet(viewsets.ModelViewSet):
    queryset = Customer.objects.select_related('user')
    serializer_class = CustomerSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['loyalty_points']
    search_fields = ['user__first_name', 'user__last_name', 'user__email']
    
    @action(detail=True, methods=['get'])
    def purchase_history(self, request, pk=None):
        """Historique des achats d'un client"""
        customer = self.get_object()
        sales = Sale.objects.filter(customer=customer).order_by('-sale_date')
        serializer = SaleSerializer(sales, many=True)
        return Response(serializer.data)


# =============================================================================
# BOUTIQUES ET MAGASINS
# =============================================================================

class StoreTypeViewSet(viewsets.ModelViewSet):
    queryset = StoreType.objects.all()
    serializer_class = StoreTypeSerializer
    permission_classes = [AllowAny]

class StoreNetworkViewSet(viewsets.ModelViewSet):
    queryset = StoreNetwork.objects.select_related('headquarters')
    serializer_class = StoreNetworkSerializer
    permission_classes = [AllowAny]

class StoreViewSet(viewsets.ModelViewSet):
    queryset = Store.objects.select_related('store_type', 'network', 'address').filter(is_active=True)
    serializer_class = StoreSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store_type', 'network', 'is_active']
    search_fields = ['name', 'slug', 'email', 'phone']
    
    @action(detail=True, methods=['get'])
    def statistics(self, request, pk=None):
        """Statistiques d'une boutique"""
        store = self.get_object()
        today = timezone.now().date()
        
        daily_sales = Sale.objects.filter(
            store=store,
            sale_date__date=today
        ).aggregate(
            total_amount=Sum('total_amount'),
            count_sales=Count('id')
        )
        
        low_stock = Stock.objects.filter(
            store=store,
            quantity_available__lte=F('min_stock_threshold')
        ).count()
        
        active_employees = Employee.objects.filter(store=store, is_active=True).count()
        
        return Response({
            'daily_sales': daily_sales['total_amount'] or 0,
            'daily_transactions': daily_sales['count_sales'] or 0,
            'low_stock_items': low_stock,
            'active_employees': active_employees
        })

class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.select_related('store', 'manager__user')
    serializer_class = DepartmentSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store']


# =============================================================================
# EMPLOYÉS ET RÔLES
# =============================================================================

class EmployeeRoleViewSet(viewsets.ModelViewSet):
    queryset = EmployeeRole.objects.all()
    serializer_class = EmployeeRoleSerializer
    permission_classes = [AllowAny]

class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = Employee.objects.select_related('user', 'store', 'role', 'department')
    serializer_class = EmployeeSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'department', 'role', 'is_active']
    search_fields = ['user__first_name', 'user__last_name', 'user__email']
    
    @action(detail=True, methods=['post'])
    def toggle_active(self, request, pk=None):
        """Activer/désactiver un employé"""
        employee = self.get_object()
        employee.is_active = not employee.is_active
        employee.save()
        
        serializer = self.get_serializer(employee)
        return Response(serializer.data)


# =============================================================================
# SESSIONS ET JOURNALISATION
# =============================================================================

class SessionViewSet(viewsets.ModelViewSet):
    queryset = Session.objects.select_related('user', 'store')
    serializer_class = SessionSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['user', 'store']
    
    @action(detail=True, methods=['post'])
    def logout(self, request, pk=None):
        """Terminer une session"""
        session = self.get_object()
        session.logout_time = timezone.now()
        session.save()
        
        serializer = self.get_serializer(session)
        return Response(serializer.data)

class ActivityLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ActivityLog.objects.select_related('user', 'session')
    serializer_class = ActivityLogSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['user', 'model_name', 'action']
    search_fields = ['action', 'model_name']
    ordering_fields = ['timestamp']

class SousServiceViewSet(viewsets.ModelViewSet):
    queryset = SousService.objects.select_related('session')
    serializer_class = SousServiceSerializer
    permission_classes = [AllowAny]
    
    @action(detail=True, methods=['post'])
    def end_service(self, request, pk=None):
        """Terminer un sous-service"""
        sous_service = self.get_object()
        sous_service.end_service = timezone.now()
        sous_service.save()
        
        serializer = self.get_serializer(sous_service)
        return Response(serializer.data)


# =============================================================================
# CARTES ET FIDÉLISATION
# =============================================================================

class TypeCardViewSet(viewsets.ModelViewSet):
    queryset = TypeCard.objects.all()
    serializer_class = TypeCardSerializer
    permission_classes = [AllowAny]

class CardViewSet(viewsets.ModelViewSet):
    queryset = Card.objects.select_related('type_card', 'client__user')
    serializer_class = CardSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['type_card', 'statut']
    search_fields = ['num_card', 'client__user__first_name', 'client__user__last_name']
    
    @action(detail=True, methods=['get'])
    def solde(self, request, pk=None):
        """Obtenir le solde d'une carte"""
        card = self.get_object()
        return Response({
            'num_card': card.num_card,
            'solde': card.solde,
            'max_credit': card.max_credit,
            'plafond': card.plafond,
            'client': str(card.client)
        })
    
    @action(detail=True, methods=['post'])
    def recharger(self, request, pk=None):
        """Recharger une carte"""
        card = self.get_object()
        montant = request.data.get('montant')
        
        if not montant or float(montant) <= 0:
            return Response({
                'error': 'Montant invalide'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        with transaction.atomic():
            transaction_obj = CardTransaction.objects.create(
                card=card,
                type_transaction='depot',
                montant=montant
            )
            
            card.solde += float(montant)
            card.save()
        
        serializer = CardSerializer(card)
        return Response(serializer.data)

class CardTransactionViewSet(viewsets.ModelViewSet):
    queryset = CardTransaction.objects.select_related('card')
    serializer_class = CardTransactionSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['card', 'type_transaction']
    ordering_fields = ['date_transaction']


# =============================================================================
# FOURNISSEURS ET APPROVISIONNEMENTS
# =============================================================================

class SupplierViewSet(viewsets.ModelViewSet):
    queryset = Supplier.objects.select_related('store')
    serializer_class = SupplierSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store']
    search_fields = ['name', 'contact_person']

class SupplyViewSet(viewsets.ModelViewSet):
    queryset = Supply.objects.select_related('store', 'supplier', 'utilisateur__user')
    serializer_class = SupplySerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'supplier', 'status']

class RetailSupplyViewSet(viewsets.ModelViewSet):
    queryset = RetailSupply.objects.select_related('supply')
    serializer_class = RetailSupplySerializer
    permission_classes = [AllowAny]


# =============================================================================
# PRODUITS ET CATÉGORIES
# =============================================================================

class ProductCategoryViewSet(BaseAuditViewSet):
    queryset = ProductCategory.objects.filter(is_active=True)
    serializer_class = ProductCategorySerializer
    filterset_fields = ['parent']
    search_fields = ['name', 'slug']
    ordering_fields = ['sort_order', 'name']
    
    def get_queryset(self):
        queryset = super().get_queryset()
        parent_id = self.request.query_params.get('parent_id')
        
        if parent_id == 'null' or parent_id == '':
            queryset = queryset.filter(parent__isnull=True)
        elif parent_id:
            queryset = queryset.filter(parent_id=parent_id)
            
        return queryset.order_by('sort_order', 'name')

class ProductBrandViewSet(BaseAuditViewSet):
    queryset = ProductBrand.objects.filter(is_active=True)
    serializer_class = ProductBrandSerializer
    search_fields = ['name']

class ProductViewSet(BaseAuditViewSet):
    queryset = Product.objects.select_related('category', 'brand', 'supplier').prefetch_related('variants')
    serializer_class = ProductSerializer
    filterset_fields = ['category', 'brand', 'supplier', 'status']
    search_fields = ['name', 'sku', 'description']
    
    @action(detail=True, methods=['get'])
    def stock_info(self, request, pk=None):
        """Informations de stock pour un produit"""
        product = self.get_object()
        stocks = Stock.objects.filter(product=product)
        serializer = StockSerializer(stocks, many=True)
        return Response(serializer.data)

class ProductVariantViewSet(BaseAuditViewSet):
    queryset = ProductVariant.objects.select_related('product')
    serializer_class = ProductVariantSerializer
    filterset_fields = ['product', 'selection']
    search_fields = ['barcode', 'name']


# =============================================================================
# GESTION DES STOCKS
# =============================================================================

class WarehouseViewSet(viewsets.ModelViewSet):
    queryset = Warehouse.objects.select_related('store', 'address')
    serializer_class = WarehouseSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'is_active']
    search_fields = ['name']

class BatchViewSet(viewsets.ModelViewSet):
    queryset = Batch.objects.select_related('product')
    serializer_class = BatchSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['product']

class StockViewSet(BaseAuditViewSet):
    queryset = Stock.objects.select_related('product', 'store', 'warehouse')
    serializer_class = StockSerializer
    filterset_fields = ['store', 'product', 'warehouse']
    
    @action(detail=False, methods=['get'])
    def low_stock(self, request):
        """Produits avec stock bas"""
        queryset = self.filter_queryset(self.get_queryset())
        low_stock = queryset.filter(quantity_available__lte=F('min_stock_threshold'))
        serializer = self.get_serializer(low_stock, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Statistiques de l'inventaire - VERSION CORRIGÉE"""
        try:
            store_id = request.query_params.get('store_id')
            
            filter_kwargs = {}
            if store_id and store_id not in ['null', 'undefined', '']:
                filter_kwargs['store_id'] = store_id
            
            # Statistiques globales
            total_products = Stock.objects.filter(**filter_kwargs).count()
            
            # Calcul de la valeur totale avec gestion des erreurs
            stocks = Stock.objects.filter(**filter_kwargs).select_related('product')
            total_value = 0
            
            for stock in stocks:
                try:
                    if (stock.product and 
                        stock.product.base_price and 
                        stock.quantity_available is not None):
                        total_value += float(stock.product.base_price) * stock.quantity_available
                except (TypeError, ValueError):
                    continue  # Ignorer les valeurs problématiques
            
            low_stock_count = Stock.objects.filter(
                quantity_available__lte=F('min_stock_threshold'),
                **filter_kwargs
            ).count()
            
            out_of_stock_count = Stock.objects.filter(
                quantity_available=0,
                **filter_kwargs
            ).count()

            return Response({
                'total_products': total_products,
                'total_value': round(total_value, 2),
                'low_stock_count': low_stock_count,
                'out_of_stock_count': out_of_stock_count,
                'store_filter': store_id
            })
            
        except Exception as e:
            import traceback
            print(f"Erreur détaillée dans stats: {str(e)}")
            print(traceback.format_exc())
            return Response(
                {'error': f'Erreur calcul statistiques: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Résumé de l'inventaire"""
        store_id = request.query_params.get('store_id')
        
        filter_kwargs = {}
        if store_id and store_id not in ['null', 'undefined', '']:
            filter_kwargs['store_id'] = store_id
        
        summary_data = Stock.objects.filter(**filter_kwargs).aggregate(
            total_items=Count('id'),
            total_quantity=Sum('quantity_available'),
            average_stock=Avg('quantity_available'),
            low_stock_items=Count('id', filter=Q(quantity_available__lte=F('min_stock_threshold'))),
            out_of_stock_items=Count('id', filter=Q(quantity_available=0))
        )
        
        return Response(summary_data)

class ReorderRuleViewSet(viewsets.ModelViewSet):
    queryset = ReorderRule.objects.select_related('product', 'store')
    serializer_class = ReorderRuleSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['product', 'store', 'is_active']

class StockMovementViewSet(BaseAuditViewSet):
    queryset = StockMovement.objects.select_related('store').prefetch_related('items')
    serializer_class = StockMovementSerializer
    filterset_fields = ['store', 'movement_type']

class StockMovementItemViewSet(BaseAuditViewSet):
    queryset = StockMovementItem.objects.select_related('movement', 'product', 'variant')
    serializer_class = StockMovementItemSerializer
    permission_classes = [AllowAny]

class InventoryCountViewSet(BaseAuditViewSet):
    queryset = InventoryCount.objects.select_related('store').prefetch_related('items')
    serializer_class = InventoryCountSerializer
    filterset_fields = ['store', 'status']

class InventoryCountItemViewSet(BaseAuditViewSet):
    queryset = InventoryCountItem.objects.select_related('inventory_count', 'product', 'variant')
    serializer_class = InventoryCountItemSerializer
    permission_classes = [AllowAny]

class StoreProductViewSet(BaseAuditViewSet):
    queryset = StoreProduct.objects.select_related('store', 'product')
    serializer_class = StoreProductSerializer
    filterset_fields = ['store', 'product', 'is_active']

class StoreProductVariantViewSet(BaseAuditViewSet):
    queryset = StoreProductVariant.objects.select_related('store_product', 'variant')
    serializer_class = StoreProductVariantSerializer
    permission_classes = [AllowAny]


# =============================================================================
# CAISSES
# =============================================================================

class CashRegisterViewSet(viewsets.ModelViewSet):
    queryset = CashRegister.objects.select_related('store', 'created_by', 'updated_by').filter(is_active=True)
    serializer_class = CashRegisterSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['store', 'is_active']
    search_fields = ['name', 'code', 'location']
    
    def get_queryset(self):
        queryset = super().get_queryset()
        store_id = self.request.query_params.get('store_id')
        if store_id and store_id not in ['null', 'undefined', '']:
            queryset = queryset.filter(store_id=store_id)
        return queryset
    
    def perform_create(self, serializer):
        serializer.save(
            created_by=self.request.user if self.request.user.is_authenticated else None,
            updated_by=self.request.user if self.request.user.is_authenticated else None
        )
    
    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user if self.request.user.is_authenticated else None)
    
    @action(detail=True, methods=['post'])
    def close(self, request, pk=None):
        """Fermer une caisse"""
        caisse = self.get_object()
        
        open_session = CashRegisterSession.objects.filter(
            cash_register=caisse,
            status='open'
        ).first()
        
        if open_session:
            return Response({
                'error': 'Une session est encore ouverte pour cette caisse. Veuillez fermer la session d\'abord.'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        caisse.is_active = False
        caisse.updated_by = request.user if request.user.is_authenticated else None
        caisse.save()
        
        serializer = self.get_serializer(caisse)
        return Response({
            'message': 'Caisse fermée avec succès',
            'data': serializer.data
        })

class CashRegisterSessionViewSet(viewsets.ModelViewSet):
    queryset = CashRegisterSession.objects.select_related(
        'cash_register', 'employee__user', 'session', 'created_by', 'updated_by'
    )
    serializer_class = CashRegisterSessionSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['cash_register', 'employee', 'status']
    ordering_fields = ['start_time', 'end_time']
    
    def get_queryset(self):
        queryset = super().get_queryset()
        
        cash_register_id = self.request.query_params.get('cash_register_id')
        status_filter = self.request.query_params.get('status')
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')
        
        if cash_register_id and cash_register_id not in ['null', 'undefined', '']:
            queryset = queryset.filter(cash_register_id=cash_register_id)
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        if date_from:
            queryset = queryset.filter(start_time__gte=date_from)
        if date_to:
            queryset = queryset.filter(start_time__lte=date_to)
            
        return queryset.order_by('-start_time')
    
    def perform_create(self, serializer):
        serializer.save(
            created_by=self.request.user if self.request.user.is_authenticated else None,
            updated_by=self.request.user if self.request.user.is_authenticated else None
        )
    
    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user if self.request.user.is_authenticated else None)
    
    @action(detail=True, methods=['post'])
    def close_session(self, request, pk=None):
        """Fermer une session de caisse"""
        session = self.get_object()
        
        if session.status == 'closed':
            return Response({
                'error': 'Cette session est déjà fermée'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        with transaction.atomic():
            actual_balance = request.data.get('actual_balance')
            if actual_balance is None:
                return Response({
                    'error': 'Le solde réel est requis'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            session.end_time = timezone.now()
            session.status = 'closed'
            session.actual_balance = actual_balance
            session.difference = float(actual_balance) - float(session.expected_balance)
            session.updated_by = self.request.user if self.request.user.is_authenticated else None
            session.save()
            
            session.cash_register.current_balance = actual_balance
            session.cash_register.save()
        
        serializer = self.get_serializer(session)
        return Response({
            'message': 'Session fermée avec succès',
            'data': serializer.data
        })

class CashTransactionViewSet(viewsets.ModelViewSet):
    queryset = CashTransaction.objects.select_related(
        'session', 'currency', 'payment_method', 'sale', 'customer', 'created_by', 'updated_by'
    )
    serializer_class = CashTransactionSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['session', 'transaction_type', 'payment_method', 'currency']
    ordering_fields = ['transaction_time', 'amount']
    
    def get_queryset(self):
        queryset = super().get_queryset()
        
        session_id = self.request.query_params.get('session_id')
        transaction_type = self.request.query_params.get('transaction_type')
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')
        
        if session_id and session_id not in ['null', 'undefined', '']:
            queryset = queryset.filter(session_id=session_id)
        if transaction_type:
            queryset = queryset.filter(transaction_type=transaction_type)
        if date_from:
            queryset = queryset.filter(transaction_time__gte=date_from)
        if date_to:
            queryset = queryset.filter(transaction_time__lte=date_to)
            
        return queryset.order_by('-transaction_time')
    
    def perform_create(self, serializer):
        with transaction.atomic():
            transaction_obj = serializer.save(created_by=self.request.user if self.request.user.is_authenticated else None)
            
            session = transaction_obj.session
            if transaction_obj.transaction_type in ['sale', 'deposit', 'open']:
                session.expected_balance += transaction_obj.amount
            elif transaction_obj.transaction_type in ['return', 'withdrawal']:
                session.expected_balance -= transaction_obj.amount
            
            session.save()
    
    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user if self.request.user.is_authenticated else None)


# =============================================================================
# CONFIGURATIONS
# =============================================================================

class PaymentMethodViewSet(viewsets.ModelViewSet):
    queryset = PaymentMethod.objects.filter(is_active=True)
    serializer_class = PaymentMethodSerializer
    permission_classes = [AllowAny]

class TaxRateViewSet(viewsets.ModelViewSet):
    queryset = TaxRate.objects.filter(is_active=True)
    serializer_class = TaxRateSerializer
    permission_classes = [AllowAny]

class SaleStatusViewSet(viewsets.ModelViewSet):
    queryset = SaleStatus.objects.all()
    serializer_class = SaleStatusSerializer
    permission_classes = [AllowAny]


# =============================================================================
# VENTES ET PAIEMENTS
# =============================================================================

class SaleViewSet(viewsets.ModelViewSet):
    queryset = Sale.objects.select_related(
        'store', 'customer__user', 'employee__user', 'caisse', 'cash_session', 'status', 'delivery_address'
    ).prefetch_related('items', 'payments')
    serializer_class = SaleSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'customer', 'employee', 'caisse', 'status']
    ordering_fields = ['sale_date', 'total_amount']
    
    @action(detail=True, methods=['post'])
    def process_payment(self, request, pk=None):
        """Traiter un paiement pour une vente"""
        sale = self.get_object()
        payment_data = request.data
        
        with transaction.atomic():
            payment = SalePayment.objects.create(
                sale=sale,
                payment_method_id=payment_data.get('payment_method'),
                amount=payment_data.get('amount'),
                reference=payment_data.get('reference', ''),
                processed_by=request.user.employee if request.user.is_authenticated and hasattr(request.user, 'employee') else None
            )
            
            if sale.is_fully_paid:
                paid_status = SaleStatus.objects.get(code='paid')
                sale.status = paid_status
                sale.save()
        
        serializer = SalePaymentSerializer(payment)
        return Response(serializer.data)

class SalePaymentViewSet(viewsets.ModelViewSet):
    queryset = SalePayment.objects.select_related('sale', 'payment_method', 'processed_by__user')
    serializer_class = SalePaymentSerializer
    permission_classes = [AllowAny]

class SaleItemViewSet(viewsets.ModelViewSet):
    queryset = SaleItem.objects.select_related('sale', 'product', 'variant')
    serializer_class = SaleItemSerializer
    permission_classes = [AllowAny]


# =============================================================================
# LIVRAISONS
# =============================================================================

class DeliveryAddressViewSet(viewsets.ModelViewSet):
    queryset = DeliveryAddress.objects.select_related('customer__user', 'address')
    serializer_class = DeliveryAddressSerializer
    permission_classes = [AllowAny]

class DeliveryVehicleViewSet(viewsets.ModelViewSet):
    queryset = DeliveryVehicle.objects.select_related('store')
    serializer_class = DeliveryVehicleSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'is_active']

class DeliveryRouteViewSet(viewsets.ModelViewSet):
    queryset = DeliveryRoute.objects.select_related('store', 'driver__user', 'vehicle')
    serializer_class = DeliveryRouteSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'driver']

class DeliveryViewSet(viewsets.ModelViewSet):
    queryset = Delivery.objects.select_related('sale', 'delivery_address', 'assigned_driver__user', 'route')
    serializer_class = DeliverySerializer
    permission_classes = [AllowAny]
    filterset_fields = ['status', 'assigned_driver']

class DeliveryScheduleViewSet(viewsets.ModelViewSet):
    queryset = DeliverySchedule.objects.select_related('delivery', 'route')
    serializer_class = DeliveryScheduleSerializer
    permission_classes = [AllowAny]


# =============================================================================
# RETOURS ET REMBOURSEMENTS
# =============================================================================

class ReturnReasonViewSet(BaseAuditViewSet):
    queryset = ReturnReason.objects.all()
    serializer_class = ReturnReasonSerializer
    permission_classes = [AllowAny]

class ProductReturnViewSet(BaseAuditViewSet):
    queryset = ProductReturn.objects.select_related('original_sale', 'store', 'customer__user', 'return_reason')
    serializer_class = ProductReturnSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'customer', 'status']

class ReturnItemViewSet(BaseAuditViewSet):
    queryset = ReturnItem.objects.select_related('product_return', 'sale_item')
    serializer_class = ReturnItemSerializer
    permission_classes = [AllowAny]

class RefundViewSet(BaseAuditViewSet):
    queryset = Refund.objects.select_related('product_return', 'refund_method', 'processed_by__user')
    serializer_class = RefundSerializer
    permission_classes = [AllowAny]

class ReturnedProductViewSet(viewsets.ModelViewSet):
    queryset = ReturnedProduct.objects.select_related('employee__user', 'sell')
    serializer_class = ReturnedProductSerializer
    permission_classes = [AllowAny]


# =============================================================================
# TRANSACTIONS DIVERSES
# =============================================================================

class TransactionViewSet(viewsets.ModelViewSet):
    queryset = Transaction.objects.select_related('user__user')
    serializer_class = TransactionSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['type_transaction']

class MobileMoneyViewSet(viewsets.ModelViewSet):
    queryset = MobileMoney.objects.select_related('employee__user', 'caisse_session')
    serializer_class = MobileMoneySerializer
    permission_classes = [AllowAny]

class UniteViewSet(viewsets.ModelViewSet):
    queryset = Unite.objects.select_related('employee__user')
    serializer_class = UniteSerializer
    permission_classes = [AllowAny]

class WithdrawalCodeViewSet(viewsets.ModelViewSet):
    queryset = WithdrawalCode.objects.select_related('employee__user')
    serializer_class = WithdrawalCodeSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['status']


# =============================================================================
# PROMOTIONS ET MARKETING
# =============================================================================

class PromotionViewSet(viewsets.ModelViewSet):
    queryset = Promotion.objects.select_related('product', 'variante', 'store')
    serializer_class = PromotionSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store']

class CampaignViewSet(viewsets.ModelViewSet):
    queryset = Campaign.objects.select_related('store').prefetch_related('target_customers')
    serializer_class = CampaignSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'campaign_type']


# =============================================================================
# COMPTABILITÉ ET ANALYSE
# =============================================================================

class ExpenseCategoryViewSet(viewsets.ModelViewSet):
    queryset = ExpenseCategory.objects.all()
    serializer_class = ExpenseCategorySerializer
    permission_classes = [AllowAny]

class ExpenseViewSet(viewsets.ModelViewSet):
    queryset = Expense.objects.select_related('store', 'category', 'approved_by__user')
    serializer_class = ExpenseSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'category']

class AccountingPeriodViewSet(BaseAuditViewSet):
    queryset = AccountingPeriod.objects.all()
    serializer_class = AccountingPeriodSerializer
    permission_classes = [AllowAny]

class GeneralLedgerViewSet(BaseAuditViewSet):
    queryset = GeneralLedger.objects.select_related('period')
    serializer_class = GeneralLedgerSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['period', 'account_number']

class FinancialReportViewSet(BaseAuditViewSet):
    queryset = FinancialReport.objects.select_related('store', 'period', 'generated_by')
    serializer_class = FinancialReportSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'report_type', 'period']

class KPIViewSet(viewsets.ModelViewSet):
    queryset = KPI.objects.all()
    serializer_class = KPISerializer
    permission_classes = [AllowAny]

class KPIMeasurementViewSet(viewsets.ModelViewSet):
    queryset = KPIMeasurement.objects.select_related('kpi', 'store')
    serializer_class = KPIMeasurementSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['kpi', 'store']

class DashboardViewSet(viewsets.ModelViewSet):
    queryset = Dashboard.objects.select_related('user')
    serializer_class = DashboardSerializer
    permission_classes = [AllowAny]


# =============================================================================
# SÉCURITÉ ET MAINTENANCE
# =============================================================================

class SecurityIncidentViewSet(viewsets.ModelViewSet):
    queryset = SecurityIncident.objects.select_related('store', 'reported_by__user')
    serializer_class = SecurityIncidentSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'incident_type', 'severity']

class DataBackupViewSet(viewsets.ModelViewSet):
    queryset = DataBackup.objects.all()
    serializer_class = DataBackupSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['backup_type']

class MaintenanceTaskViewSet(viewsets.ModelViewSet):
    queryset = MaintenanceTask.objects.select_related('store', 'assigned_to__user')
    serializer_class = MaintenanceTaskSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'task_type', 'status']

class SupportTicketViewSet(viewsets.ModelViewSet):
    queryset = SupportTicket.objects.select_related('store', 'created_by__user', 'assigned_to__user')
    serializer_class = SupportTicketSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'priority', 'status']


# =============================================================================
# GESTION DES ERREURS
# =============================================================================

class ErrorReportViewSet(viewsets.ModelViewSet):
    queryset = ErrorReport.objects.select_related('user__user')
    serializer_class = ErrorReportSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['resolved']
    
    @action(detail=True, methods=['post'])
    def mark_resolved(self, request, pk=None):
        """Marquer un rapport d'erreur comme résolu"""
        error_report = self.get_object()
        error_report.resolved = True
        error_report.save()
        
        serializer = self.get_serializer(error_report)
        return Response(serializer.data)


# =============================================================================
# ANALYTICS ET RAPPORTS
# =============================================================================

class AnalyticsViewSet(viewsets.ViewSet):
    permission_classes = [AllowAny]
    
    @action(detail=False, methods=['get'])
    def dashboard_stats(self, request):
        """Statistiques du tableau de bord"""
        try:
            store_id = request.query_params.get('store_id')
            
            filter_kwargs = {}
            if store_id and store_id not in ['null', 'undefined', '']:
                filter_kwargs['store_id'] = store_id
            
            end_date = timezone.now()
            start_date = end_date - timedelta(days=30)
            
            # Chiffre d'affaires
            ca_result = Sale.objects.filter(
                sale_date__range=[start_date, end_date],
                **filter_kwargs
            ).aggregate(total=Sum('total_amount'))
            ca_total = ca_result['total'] or 0
            
            # Nombre de ventes
            nb_ventes = Sale.objects.filter(
                sale_date__range=[start_date, end_date],
                **filter_kwargs
            ).count()
            
            # Clients actifs
            clients_actifs = Customer.objects.filter(
                last_purchase__range=[start_date, end_date]
            ).count()
            
            # Sessions de caisse actives
            sessions_actives = CashRegisterSession.objects.filter(
                status='open',
                **filter_kwargs
            ).count()
            
            # Produits en stock bas
            low_stock = Stock.objects.filter(
                quantity_available__lte=F('min_stock_threshold'),
                **filter_kwargs
            ).count()

            return Response({
                'chiffre_affaires': float(ca_total),
                'nombre_ventes': nb_ventes,
                'clients_actifs': clients_actifs,
                'sessions_caisse_actives': sessions_actives,
                'produits_stock_bas': low_stock,
                'periode': {
                    'debut': start_date,
                    'fin': end_date
                }
            })
            
        except Exception as e:
            print(f"Erreur dans dashboard_stats: {str(e)}")
            return Response(
                {'error': f'Erreur serveur: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# =============================================================================
# ADRESSES ET AUTRES
# =============================================================================

class AddressViewSet(viewsets.ModelViewSet):
    queryset = Address.objects.all()
    serializer_class = AddressSerializer
    permission_classes = [AllowAny]
    search_fields = ['address_line1', 'city', 'postal_code']

class CurrencyViewSet(viewsets.ModelViewSet):
    queryset = Currency.objects.all()
    serializer_class = CurrencySerializer
    permission_classes = [AllowAny]

class StoreOwnershipViewSet(viewsets.ModelViewSet):
    queryset = StoreOwnership.objects.select_related('store', 'owner__user')
    serializer_class = StoreOwnershipSerializer
    permission_classes = [AllowAny]

class StoreShareholderViewSet(viewsets.ModelViewSet):
    queryset = StoreShareholder.objects.select_related('store', 'shareholder__user')
    serializer_class = StoreShareholderSerializer
    permission_classes = [AllowAny]

class LoyaltyProgramViewSet(viewsets.ModelViewSet):
    queryset = LoyaltyProgram.objects.select_related('store')
    serializer_class = LoyaltyProgramSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['store', 'is_active']

class LoyaltyRewardViewSet(viewsets.ModelViewSet):
    queryset = LoyaltyReward.objects.select_related('program', 'free_product')
    serializer_class = LoyaltyRewardSerializer
    permission_classes = [AllowAny]


# =============================================================================
# VUES PERSONNALISÉES POUR LES RAPPORTS ET UTILITAIRES
# =============================================================================

class HealthCheckView(APIView):
    """Health check de l'API"""
    permission_classes = [AllowAny]
    
    def get(self, request):
        return Response({
            "status": "healthy",
            "timestamp": timezone.now(),
            "version": "1.0.0",
            "database": "connected"
        })

class ExportSalesCSVView(APIView):
    """Export des ventes en CSV"""
    permission_classes = [AllowAny]
    
    def get(self, request):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="sales_export_{datetime.now().date()}.csv"'
        
        writer = csv.writer(response)
        writer.writerow(['Date', 'Ticket', 'Client', 'Montant', 'Méthode Paiement'])
        
        sales = Sale.objects.all()[:100]
        for sale in sales:
            writer.writerow([
                sale.sale_date.date(),
                sale.ticket_number,
                sale.customer.user.get_full_name() if sale.customer else 'Anonyme',
                sale.total_amount,
                ', '.join([pm.payment_method.name for pm in sale.payments.all()])
            ])
        
        return response

class SalesSummaryView(APIView):
    """Résumé des ventes"""
    permission_classes = [AllowAny]
    
    def get(self, request):
        try:
            store_id = request.query_params.get('store_id')
            start_date_str = request.query_params.get('start_date')
            end_date_str = request.query_params.get('end_date')
            
            # Gestion des dates par défaut
            if end_date_str:
                end_date = timezone.make_aware(datetime.strptime(end_date_str, '%Y-%m-%d'))
            else:
                end_date = timezone.now()
                
            if start_date_str:
                start_date = timezone.make_aware(datetime.strptime(start_date_str, '%Y-%m-%d'))
            else:
                start_date = end_date - timedelta(days=30)
            
            # Validation des dates
            if start_date > end_date:
                return Response(
                    {'error': 'La date de début ne peut pas être après la date de fin'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            filter_kwargs = {'sale_date__range': [start_date, end_date]}
            if store_id and store_id not in ['null', 'undefined', '']:
                filter_kwargs['store_id'] = store_id
            
            # Vérifier s'il y a des données
            has_data = Sale.objects.filter(**filter_kwargs).exists()
            if not has_data:
                return Response({
                    'period': {
                        'start': start_date,
                        'end': end_date
                    },
                    'summary': {
                        'total_sales': 0,
                        'total_transactions': 0,
                        'average_sale': 0,
                        'total_discount': 0
                    },
                    'daily_breakdown': [],
                    'message': 'Aucune donnée de vente pour cette période'
                })
            
            sales_data = Sale.objects.filter(**filter_kwargs).aggregate(
                total_sales=Sum('total_amount'),
                total_transactions=Count('id'),
                average_sale=Avg('total_amount'),
                total_discount=Sum('discount_amount')
            )
            
            daily_sales = Sale.objects.filter(**filter_kwargs).extra({
                'date': "DATE(sale_date)"
            }).values('date').annotate(
                daily_total=Sum('total_amount'),
                daily_count=Count('id')
            ).order_by('date')
            
            return Response({
                'period': {
                    'start': start_date,
                    'end': end_date
                },
                'summary': sales_data,
                'daily_breakdown': list(daily_sales)
            })
            
        except ValueError as e:
            return Response(
                {'error': 'Format de date invalide. Utilisez YYYY-MM-DD'},
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            print(f"Erreur dans SalesSummaryView: {str(e)}")
            return Response(
                {'error': f'Erreur serveur: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class InventoryReportView(APIView):
    """Rapport d'inventaire"""
    permission_classes = [AllowAny]
    
    def get(self, request):
        try:
            store_id = request.query_params.get('store_id')
            
            filter_kwargs = {}
            if store_id and store_id not in ['null', 'undefined', '']:
                filter_kwargs['store_id'] = store_id
            
            low_stock = Stock.objects.filter(
                quantity_available__lte=F('min_stock_threshold'),
                **filter_kwargs
            ).select_related('product').values(
                'product__name',
                'quantity_available',
                'min_stock_threshold'
            )
            
            top_products = SaleItem.objects.filter(
                sale__store_id=store_id
            ).values(
                'product__name',
                'product__sku'
            ).annotate(
                total_sold=Sum('quantity'),
                total_revenue=Sum('line_total')
            ).order_by('-total_sold')[:10]
            
            return Response({
                'low_stock_items': list(low_stock),
                'top_products': list(top_products)
            })
            
        except Exception as e:
            print(f"Erreur dans InventoryReportView: {str(e)}")
            return Response(
                {'error': f'Erreur serveur: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class FinancialSummaryView(APIView):
    """Résumé financier"""
    permission_classes = [AllowAny]
    
    def get(self, request):
        try:
            store_id = request.query_params.get('store_id')
            period = request.query_params.get('period', 'month')
            
            end_date = timezone.now()
            if period == 'month':
                start_date = end_date - timedelta(days=30)
            elif period == 'quarter':
                start_date = end_date - timedelta(days=90)
            else:
                start_date = end_date - timedelta(days=365)
            
            filter_kwargs = {'sale_date__range': [start_date, end_date]}
            if store_id and store_id not in ['null', 'undefined', '']:
                filter_kwargs['store_id'] = store_id
            
            revenue_data = Sale.objects.filter(**filter_kwargs).aggregate(
                total_revenue=Sum('total_amount'),
                total_tax=Sum('tax_amount'),
                total_discount=Sum('discount_amount')
            )
            
            expense_filter = {'expense_date__range': [start_date, end_date]}
            if store_id and store_id not in ['null', 'undefined', '']:
                expense_filter['store_id'] = store_id
                
            expense_data = Expense.objects.filter(**expense_filter).aggregate(total_expenses=Sum('amount'))
            
            revenue = revenue_data['total_revenue'] or 0
            expenses = expense_data['total_expenses'] or 0
            profit = revenue - expenses
            
            return Response({
                'period': {
                    'start': start_date,
                    'end': end_date,
                    'type': period
                },
                'revenue': {
                    'total': revenue,
                    'tax': revenue_data['total_tax'] or 0,
                    'discount': revenue_data['total_discount'] or 0
                },
                'expenses': expenses,
                'profit': profit,
                'margin': (profit / revenue * 100) if revenue > 0 else 0
            })
            
        except Exception as e:
            print(f"Erreur dans FinancialSummaryView: {str(e)}")
            return Response(
                {'error': f'Erreur serveur: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class DailySalesStatsView(APIView):
    """Statistiques des ventes quotidiennes"""
    permission_classes = [AllowAny]
    
    def get(self, request):
        try:
            store_id = request.query_params.get('store_id')
            days = int(request.query_params.get('days', 7))
            
            end_date = timezone.now().date()
            start_date = end_date - timedelta(days=days-1)
            
            filter_kwargs = {'sale_date__date__range': [start_date, end_date]}
            if store_id and store_id not in ['null', 'undefined', '']:
                filter_kwargs['store_id'] = store_id
            
            daily_stats = Sale.objects.filter(**filter_kwargs).extra({
                'date': "DATE(sale_date)"
            }).values('date').annotate(
                total_sales=Sum('total_amount'),
                transaction_count=Count('id'),
                avg_transaction=Avg('total_amount')
            ).order_by('date')
            
            # Calculer les totaux
            total_period_sales = sum(stat['total_sales'] or 0 for stat in daily_stats)
            total_transactions = sum(stat['transaction_count'] or 0 for stat in daily_stats)
            
            return Response({
                'period': {
                    'start': start_date.isoformat(),
                    'end': end_date.isoformat(),
                    'days': days
                },
                'daily_stats': list(daily_stats),
                'total_period_sales': float(total_period_sales),
                'total_transactions': total_transactions
            })
            
        except Exception as e:
            print(f"Erreur dans DailySalesStatsView: {str(e)}")
            return Response(
                {'error': f'Erreur serveur: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class TopProductsView(APIView):
    """Produits les plus vendus"""
    permission_classes = [AllowAny]
    
    def get(self, request):
        try:
            store_id = request.query_params.get('store_id')
            limit = int(request.query_params.get('limit', 10))
            days = int(request.query_params.get('days', 30))
            
            end_date = timezone.now()
            start_date = end_date - timedelta(days=days)
            
            filter_kwargs = {'sale__sale_date__range': [start_date, end_date]}
            if store_id and store_id not in ['null', 'undefined', '']:
                filter_kwargs['sale__store_id'] = store_id
            
            top_products = SaleItem.objects.filter(**filter_kwargs).values(
                'product__name',
                'product__sku',
                'product__category__name'
            ).annotate(
                units_sold=Sum('quantity'),
                total_revenue=Sum('line_total'),
                transaction_count=Count('sale', distinct=True)
            ).order_by('-total_revenue')[:limit]
            
            return Response({
                'period': {
                    'start': start_date,
                    'end': end_date
                },
                'top_products': list(top_products)
            })
            
        except Exception as e:
            print(f"Erreur dans TopProductsView: {str(e)}")
            return Response(
                {'error': f'Erreur serveur: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class CustomerAnalyticsView(APIView):
    """Analytiques clients"""
    permission_classes = [AllowAny]
    
    def get(self, request):
        try:
            store_id = request.query_params.get('store_id')
            days = int(request.query_params.get('days', 90))
            
            end_date = timezone.now()
            start_date = end_date - timedelta(days=days)
            
            filter_kwargs = {'sale_date__range': [start_date, end_date]}
            if store_id and store_id not in ['null', 'undefined', '']:
                filter_kwargs['store_id'] = store_id
            
            active_customers = Sale.objects.filter(**filter_kwargs).values(
                'customer'
            ).distinct().count()
            
            customer_spending = Sale.objects.filter(
                **filter_kwargs,
                customer__isnull=False
            ).values('customer').annotate(
                total_spent=Sum('total_amount'),
                visit_count=Count('id')
            ).aggregate(
                avg_spending=Avg('total_spent'),
                avg_visits=Avg('visit_count')
            )
            
            new_customers = Customer.objects.filter(
                first_purchase__range=[start_date, end_date]
            ).count()
            
            return Response({
                'period': {
                    'start': start_date,
                    'end': end_date
                },
                'active_customers': active_customers,
                'new_customers': new_customers,
                'average_spending': customer_spending['avg_spending'] or 0,
                'average_visits': customer_spending['avg_visits'] or 0
            })
            
        except Exception as e:
            print(f"Erreur dans CustomerAnalyticsView: {str(e)}")
            return Response(
                {'error': f'Erreur serveur: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )