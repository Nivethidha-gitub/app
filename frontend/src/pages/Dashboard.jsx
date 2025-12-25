import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import {
  CalendarDays,
  Apple,
  Heart,
  Smile,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Sparkles
} from 'lucide-react';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Dashboard = () => {
  const { user, getAuthHeaders } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [summaryRes, chartsRes] = await Promise.all([
        axios.get(`${API_URL}/dashboard/summary`, { headers: getAuthHeaders() }),
        axios.get(`${API_URL}/dashboard/charts`, { headers: getAuthHeaders() })
      ]);
      setSummary(summaryRes.data);
      setCharts(chartsRes.data);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getMoodEmoji = (mood) => {
    const emojis = {
      happy: '😊',
      sad: '😢',
      anxious: '😰',
      irritable: '😤',
      calm: '😌',
      tired: '😴'
    };
    return emojis[mood] || '😊';
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-pulse text-primary">Loading your dashboard...</div>
        </div>
      </Layout>
    );
  }

  const quickActions = [
    { icon: CalendarDays, label: 'Log Period', path: '/period-tracker', color: 'text-rose-500' },
    { icon: Apple, label: 'Log Meal', path: '/food-intake', color: 'text-green-500' },
    { icon: Smile, label: 'Log Mood', path: '/mood-tracker', color: 'text-amber-500' },
    { icon: Heart, label: 'PCOS Check', path: '/pcos-guidance', color: 'text-purple-500' }
  ];

  return (
    <Layout>
      <div data-testid="dashboard-page" className="space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl md:text-4xl font-semibold text-foreground">
              Hello, {summary?.user?.name || user?.name}
            </h1>
            <p className="text-muted-foreground mt-1">
              Here's your health overview for today
            </p>
          </div>
          <div className="flex gap-3">
            {quickActions.map((action, i) => (
              <Button
                key={i}
                variant="outline"
                size="sm"
                className="rounded-full gap-2"
                onClick={() => navigate(action.path)}
                data-testid={`quick-action-${action.label.toLowerCase().replace(' ', '-')}`}
              >
                <action.icon className={`w-4 h-4 ${action.color}`} />
                <span className="hidden sm:inline">{action.label}</span>
              </Button>
            ))}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Cycle Card */}
          <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">
                    Next Period
                  </p>
                  <p className="font-serif text-2xl font-semibold text-foreground mt-2">
                    {summary?.cycle?.days_until_next !== null 
                      ? `${summary.cycle.days_until_next} days`
                      : 'Not set'}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Day {summary?.cycle?.current_cycle_day || '-'} of cycle
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-rose-100 flex items-center justify-center">
                  <CalendarDays className="w-6 h-6 text-rose-500" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Food Score Card */}
          <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">
                    Today's Food Score
                  </p>
                  <p className="font-serif text-2xl font-semibold text-foreground mt-2">
                    {summary?.today?.food_score ?? '--'}/100
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {summary?.today?.meals_logged || 0} meals logged
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                  <Apple className="w-6 h-6 text-green-500" />
                </div>
              </div>
              {summary?.today?.food_score && (
                <Progress value={summary.today.food_score} className="mt-4 h-2" />
              )}
            </CardContent>
          </Card>

          {/* Mood Card */}
          <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">
                    Today's Mood
                  </p>
                  <p className="font-serif text-2xl font-semibold text-foreground mt-2 capitalize">
                    {summary?.today?.mood || 'Not logged'}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Energy: {summary?.today?.energy || '-'}/5
                  </p>
                </div>
                <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center text-2xl">
                  {summary?.today?.mood ? getMoodEmoji(summary.today.mood) : '😊'}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* PCOS Risk Card */}
          <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">
                    PCOS Status
                  </p>
                  <p className="font-serif text-2xl font-semibold text-foreground mt-2 capitalize">
                    {summary?.health?.pcos_risk_level || 'Check now'}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {summary?.health?.last_pcos_check 
                      ? `Last: ${new Date(summary.health.last_pcos_check).toLocaleDateString()}`
                      : 'No recent check'}
                  </p>
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  summary?.health?.pcos_risk_level === 'high' 
                    ? 'bg-red-100' 
                    : summary?.health?.pcos_risk_level === 'moderate'
                    ? 'bg-amber-100'
                    : 'bg-purple-100'
                }`}>
                  <Heart className={`w-6 h-6 ${
                    summary?.health?.pcos_risk_level === 'high'
                      ? 'text-red-500'
                      : summary?.health?.pcos_risk_level === 'moderate'
                      ? 'text-amber-500'
                      : 'text-purple-500'
                  }`} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Food Score Trend */}
          <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <CardHeader>
              <CardTitle className="font-serif text-xl flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Food Score Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              {charts?.food_score_trend?.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart data={charts.food_score_trend}>
                    <defs>
                      <linearGradient id="foodGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 12 }}
                      tickFormatter={(date) => new Date(date).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                    />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="score" 
                      stroke="hsl(var(--primary))" 
                      fill="url(#foodGradient)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <Apple className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>Start logging your meals to see trends</p>
                    <Button 
                      variant="link" 
                      onClick={() => navigate('/food-intake')}
                      className="mt-2"
                    >
                      Log your first meal <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Mood & Energy Trend */}
          <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <CardHeader>
              <CardTitle className="font-serif text-xl flex items-center gap-2">
                <Smile className="w-5 h-5 text-amber-500" />
                Mood & Energy Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              {charts?.mood_trend?.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={charts.mood_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 12 }}
                      tickFormatter={(date) => new Date(date).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                    />
                    <YAxis domain={[0, 5]} tick={{ fontSize: 12 }} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="energy_level" 
                      stroke="hsl(var(--secondary))" 
                      strokeWidth={2}
                      dot={{ fill: 'hsl(var(--secondary))' }}
                      name="Energy Level"
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <Smile className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>Start tracking your mood to see patterns</p>
                    <Button 
                      variant="link" 
                      onClick={() => navigate('/mood-tracker')}
                      className="mt-2"
                    >
                      Log your mood <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Tips */}
        <Card className="bg-gradient-to-r from-primary/10 to-secondary/10 border-none">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-medium text-foreground mb-2">
                  Daily Tip
                </h3>
                <p className="text-muted-foreground">
                  {summary?.user?.has_pcos 
                    ? "Remember to include anti-inflammatory foods like leafy greens and berries in your diet today. They help manage PCOS symptoms naturally."
                    : "Stay hydrated! Drinking enough water helps reduce bloating and cramps during your cycle."}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Dashboard;
