import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Stopwatch from './pages/Stopwatch';
import Rank from './pages/Rank';

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Layout />}>
                    <Route index element={<Navigate to="/stopwatch" replace />} />
                    <Route path="stopwatch" element={<Stopwatch />} />
                    <Route path="rank" element={<Rank />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
