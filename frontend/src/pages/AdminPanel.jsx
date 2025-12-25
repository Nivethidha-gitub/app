import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, CalendarDays, Apple, Smile, Heart, TrendingUp } from 'lucide-react';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminPanel = () => {
  const { getAuthHeaders } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API_URL}/admin/stats`, { headers: getAuthHeaders() });
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-pulse text-primary">Loading...</div>
        </div>
      </Layout>
    );
  }

  const statCards = [
    {
      title: 'Total Users',
      value: stats?.total_users || 0,
      icon: Users,
      color: 'text-blue-500',
      bg: 'bg-blue-100'
    },
    {
      title: 'Periods Logged',
      value: stats?.total_periods_logged || 0,
      icon: CalendarDays,
      color: 'text-rose-500',
      bg: 'bg-rose-100'
    },
    {
      title: 'Food Logs',
      value: stats?.total_food_logs || 0,
      icon: Apple,
      color: 'text-green-500',
      bg: 'bg-green-100'
    },
    {
      title: 'Mood Logs',
      value: stats?.total_mood_logs || 0,
      icon: Smile,
      color: 'text-amber-500',
      bg: 'bg-amber-100'
    },
    {
      title: 'PCOS Logs',
      value: stats?.total_pcos_logs || 0,
      icon: Heart,
      color: 'text-purple-500',
      bg: 'bg-purple-100'
    }
  ];

  return (
    <Layout>
      <div data-testid="admin-panel-page" className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="font-serif text-3xl font-semibold text-foreground">Admin Panel</h1>
          <p className="text-muted-foreground mt-1">View anonymous statistics (no personal data)</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {statCards.map((stat, i) => (
            <Card key={i} className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">
                      {stat.title}
                    </p>
                    <p className="font-serif text-3xl font-semibold text-foreground mt-2">
                      {stat.value.toLocaleString()}
                    </p>
                  </div>
                  <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center`}>
                    <stat.icon className={`w-6 h-6 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Anonymous Stats */}
        <Card className="bg-gradient-to-r from-primary/10 to-secondary/10 border-none">
          <CardHeader>
            <CardTitle className="font-serif text-xl flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Anonymous Insights
            </CardTitle>
            <CardDescription>
              Aggregated data with no personal information
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 bg-background/50 rounded-xl">
                <p className="text-sm text-muted-foreground">Users with PCOS</p>
                <p className="font-serif text-3xl font-semibold text-foreground mt-1">
                  {stats?.anonymous_stats?.users_with_pcos_percentage || 0}%
                </p>
              </div>
              <div className="p-6 bg-background/50 rounded-xl">
                <p className="text-sm text-muted-foreground">Average Cycle Length</p>
                <p className="font-serif text-3xl font-semibold text-foreground mt-1">
                  {stats?.anonymous_stats?.average_cycle_length || 28} days
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Privacy Note */}
        <Card className="bg-muted/30 border-none">
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground text-sm">
              This admin panel only displays anonymous, aggregated statistics. 
              No personal user data is accessible or displayed here in compliance with privacy best practices.
            </p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default AdminPanel;
