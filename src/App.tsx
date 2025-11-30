<<<<<<< HEAD
import { Toaster } from "@/components/ui/sonner";  // ← el tuyo
=======
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Login from "./pages/Login";
import QuickDashboard from "./pages/QuickDashboard";
import Datasets from "./pages/Datasets";
import CreateDataset from "./pages/CreateDataset";
import DatasetVersions from "./pages/DatasetVersions";
import CreateVersion from "./pages/CreateVersion";
import Dashboard from "./pages/Dashboard";
import ShareLinks from "./pages/ShareLinks";
import PublicDashboard from "./pages/PublicDashboard";
import NotFound from "./pages/NotFound";
<<<<<<< HEAD
import PublicStaticDashboard from "./pages/PublicStaticDashboard";
import PublicFullDashboard from "./pages/PublicFullDashboard";
=======
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
<<<<<<< HEAD

      {/* ⭐ TU SONNER PERSONALIZADO ⭐ */}
      <Toaster richColors position="top-right" />

=======
      <Toaster />
      <Sonner />
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Index />} />
          <Route path="/quick-dashboard" element={<QuickDashboard />} />
          <Route path="/datasets" element={<Datasets />} />
          <Route path="/datasets/create" element={<CreateDataset />} />
          <Route path="/datasets/:datasetId/versions" element={<DatasetVersions />} />
          <Route path="/datasets/:datasetId/versions/create" element={<CreateVersion />} />
          <Route path="/datasets/:datasetId/versions/:versionId/dashboard" element={<Dashboard />} />
          <Route path="/datasets/:datasetId/versions/:versionId/share-links" element={<ShareLinks />} />
          <Route path="/public/:token" element={<PublicDashboard />} />
<<<<<<< HEAD
          <Route path="/public-static/:token" element={<PublicStaticDashboard />} />  
          <Route path="/public-dashboard/:token" element={<PublicFullDashboard />} />
=======
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
