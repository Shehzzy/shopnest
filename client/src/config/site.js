export const site = {
  name: 'ShopNest',
  tagline: 'Curated everyday essentials, delivered across Pakistan with cash on delivery.',
  authQuote: 'Good things, thoughtfully chosen.',
  authImage: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=70',
  registerSubtitle: 'Track orders, save your details and check out faster.',
  registerRoles: [],
  homeFor: (user) => (user?.role === 'admin' ? '/admin' : '/'),
  demoAccounts: [
    { label: 'Admin', email: 'admin@shopnest.dev', password: 'Admin@12345' },
    { label: 'Customer', email: 'customer@shopnest.dev', password: 'Customer@123' },
  ],
};
