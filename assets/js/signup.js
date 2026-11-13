// Cadastro público desativado.
// Novos usuários são criados somente no painel administrativo autenticado,
// por meio da Edge Function "leader-admin" e da API admin.auth.
(function redirectDisabledSignup() {
  'use strict';
  if (typeof window !== 'undefined' && window.location) {
    window.location.replace(window.SellerProConfig?.routes?.login || '../index.html');
  }
})();
