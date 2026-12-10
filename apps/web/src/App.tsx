import { Navigate, Route, Routes } from 'react-router-dom';
import { LayoutAdmin } from './components/LayoutAdmin';
import { RotaProtegida } from './components/RotaProtegida';
import { Agendar } from './pages/Agendar';
import { Confirmacao } from './pages/Confirmacao';
import { Agenda } from './pages/admin/Agenda';
import { Conta } from './pages/admin/Conta';
import { Financeiro } from './pages/admin/Financeiro';
import { Login } from './pages/admin/Login';
import { Profissionais } from './pages/admin/Profissionais';
import { Servicos } from './pages/admin/Servicos';

/** Rotas da aplicação (o Router fica em main.tsx para os testes usarem MemoryRouter). */
export function App() {
  return (
    <Routes>
      {/* Área pública */}
      <Route path="/" element={<Agendar />} />
      <Route path="/confirmacao" element={<Confirmacao />} />

      {/* Área administrativa */}
      <Route path="/admin/login" element={<Login />} />
      <Route path="/admin" element={<RotaProtegida />}>
        <Route element={<LayoutAdmin />}>
          <Route index element={<Navigate to="agenda" replace />} />
          <Route path="agenda" element={<Agenda />} />
          <Route path="financeiro" element={<Financeiro />} />
          <Route path="conta" element={<Conta />} />
          <Route element={<RotaProtegida papeis={['ADMIN']} />}>
            <Route path="servicos" element={<Servicos />} />
            <Route path="profissionais" element={<Profissionais />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
