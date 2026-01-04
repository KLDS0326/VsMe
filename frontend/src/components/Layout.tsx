import React from 'react';
import { Outlet } from 'react-router-dom';
// Navigation Component
import BottomNavigation from './BottomNavigation';

const Layout = () => {
    return (
        <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden">
            {/* Main Content Area */}
            <main className="flex-1 overflow-y-auto pb-20">
                <Outlet />
            </main>

            {/* Fixed Bottom Navigation */}
            <BottomNavigation />
        </div>
    );
};

export default Layout;
