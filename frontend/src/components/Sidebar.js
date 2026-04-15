import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { 
  Home, 
  Calendar, 
  BookOpen, 
  BarChart3, 
  Lightbulb, 
  GraduationCap,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  Shield,
  LineChart,
  Upload,
  TrendingUp,
  User,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

const Sidebar = () => {
  const { user, userRole, logout, isAdmin, isInstructor, isStudent } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Listen for custom toggle event from navbar
  useEffect(() => {
    const handleToggle = () => setMobileOpen(!mobileOpen);
    window.addEventListener('toggleSidebar', handleToggle);
    return () => window.removeEventListener('toggleSidebar', handleToggle);
  }, [mobileOpen]);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setMobileOpen(false);
  };

  // Navigation links based on user role - ALL roles now have Settings
  const studentLinks = [
    { to: "/dashboard", icon: Home, label: "Dashboard", color: "blue" },
    { to: "/schedule", icon: Calendar, label: "Study Schedule", color: "green" },
    { to: "/documents", icon: Upload, label: "Documents", color: "purple" },
    { to: "/productivity", icon: TrendingUp, label: "Analytics", color: "orange" },
    { to: "/recommendations", icon: Lightbulb, label: "AI Tips", color: "yellow" },
    { to: "/courses", icon: GraduationCap, label: "My Courses", color: "indigo" },
    { to: "/profile", icon: User, label: "Profile", color: "gray" },
    { to: "/settings", icon: Settings, label: "Settings", color: "gray" }
  ];

  const instructorLinks = [
    { to: "/dashboard", icon: Home, label: "Dashboard", color: "blue" },
    { to: "/students", icon: Users, label: "My Students", color: "green" },
    { to: "/class-analytics", icon: LineChart, label: "Class Analytics", color: "purple" },
    { to: "/courses", icon: GraduationCap, label: "My Courses", color: "indigo" },
    { to: "/profile", icon: User, label: "Profile", color: "gray" },
    { to: "/settings", icon: Settings, label: "Settings", color: "gray" }
  ];

  const adminLinks = [
    { to: "/dashboard", icon: Home, label: "Dashboard", color: "blue" },
    { to: "/admin/users", icon: Users, label: "Manage Users", color: "green" },
    { to: "/admin/stats", icon: BarChart3, label: "System Stats", color: "purple" },
    { to: "/profile", icon: User, label: "Profile", color: "gray" },
    { to: "/settings", icon: Settings, label: "Settings", color: "gray" }
  ];

  const getNavLinks = () => {
    if (isAdmin()) return adminLinks;
    if (isInstructor()) return instructorLinks;
    return studentLinks;
  };

  const navLinks = getNavLinks();

  const isActive = (path) => {
    if (path === '/dashboard' && location.pathname === '/') return true;
    if (path === '/profile' && location.pathname === '/profile') return true;
    if (path === '/settings' && location.pathname === '/settings') return true;
    return location.pathname === path;
  };

  // Role badge configuration
  const roleConfig = {
    admin: { 
      icon: Shield, 
      color: "text-red-500", 
      bg: "bg-red-100 dark:bg-red-900/30", 
      label: "Administrator",
      gradient: "from-red-500 to-pink-500"
    },
    instructor: { 
      icon: Users, 
      color: "text-green-500", 
      bg: "bg-green-100 dark:bg-green-900/30", 
      label: "Instructor",
      gradient: "from-green-500 to-emerald-500"
    },
    student: { 
      icon: GraduationCap, 
      color: "text-blue-500", 
      bg: "bg-blue-100 dark:bg-blue-900/30", 
      label: "Student",
      gradient: "from-blue-500 to-purple-500"
    }
  };

  const currentRole = roleConfig[userRole] || roleConfig.student;
  const RoleIcon = currentRole.icon;

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        id="sidebar-mobile-toggle"
        className="fixed top-4 left-4 z-50 md:hidden bg-white dark:bg-gray-800 p-2 rounded-lg shadow-lg"
        onClick={() => setMobileOpen(true)}
        style={{ display: 'none' }}
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Overlay for mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-full bg-white dark:bg-gray-800 shadow-2xl z-40 transition-all duration-300 ${
          collapsed ? 'w-20' : 'w-72'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 ${collapsed ? 'flex-col' : ''}`}>
          {!collapsed && (
            <div className="flex items-center space-x-2">
              <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${currentRole.gradient} flex items-center justify-center`}>
                <RoleIcon className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Study Companion
              </span>
            </div>
          )}
          {collapsed && (
            <div className={`w-8 h-8 rounded-lg bg-gradient-to-r ${currentRole.gradient} flex items-center justify-center`}>
              <RoleIcon className="w-4 h-4 text-white" />
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden md:block p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* User Profile */}
        <div className={`p-4 border-b border-gray-200 dark:border-gray-700 ${collapsed ? 'text-center' : ''}`}>
          <div className={`flex ${collapsed ? 'flex-col items-center' : 'items-center space-x-3'}`}>
            <div className={`w-10 h-10 rounded-full bg-gradient-to-r ${currentRole.gradient} flex items-center justify-center shadow-lg`}>
              <span className="text-white font-medium text-sm">
                {user?.full_name?.charAt(0) || user?.email?.charAt(0) || 'U'}
              </span>
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {user?.full_name || user?.email?.split('@')[0] || 'User'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                  {userRole || 'Student'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 py-4 overflow-y-auto">
          <div className="space-y-1 px-2">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className={`
                    flex items-center rounded-lg transition-all duration-200 group
                    ${collapsed ? 'justify-center py-3' : 'px-3 py-2.5 space-x-3'}
                    ${active 
                      ? `bg-gradient-to-r ${currentRole.gradient} text-white shadow-md` 
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                    }
                  `}
                >
                  <Icon className={`w-5 h-5 ${active ? 'text-white' : ''}`} />
                  {!collapsed && (
                    <span className="text-sm font-medium">{link.label}</span>
                  )}
                  {collapsed && (
                    <div className="absolute left-20 ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
                      {link.label}
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Footer Actions */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={handleLogout}
            className={`
              flex items-center w-full rounded-lg transition-all duration-200 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20
              ${collapsed ? 'justify-center py-3' : 'px-3 py-2.5 space-x-3'}
            `}
          >
            <LogOut className="w-5 h-5" />
            {!collapsed && <span className="text-sm font-medium">Logout</span>}
            {collapsed && (
              <div className="absolute left-20 ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                Logout
              </div>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;