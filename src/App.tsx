import React from 'react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import AppProviders from 'app/providers';
import MainLayout from 'layouts/MainLayout';
import AppRoutes from 'routes/AppRoutes';

function App() {
  return (
    <AppProviders>
      <MainLayout>
        <AppRoutes />
      </MainLayout>
      <SpeedInsights />
    </AppProviders>
  );
}

export default App;
