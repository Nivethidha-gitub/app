import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sparkles, Shirt, Heart, Droplets, Sun, Moon, Dumbbell } from 'lucide-react';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ComfortAdvisor = () => {
  const { getAuthHeaders } = useAuth();
  const [dressingTips, setDressingTips] = useState(null);
  const [selfCareTips, setSelfCareTips] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    flow_level: 'medium',
    period_day: 1,
    activity: 'normal'
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    fetchDressingTips();
  }, [filters]);

  const fetchData = async () => {
    try {
      const [dressingRes, selfCareRes] = await Promise.all([
        axios.get(`${API_URL}/comfort/dressing-tips`, { 
          headers: getAuthHeaders(),
          params: filters
        }),
        axios.get(`${API_URL}/comfort/self-care`, { headers: getAuthHeaders() })
      ]);
      setDressingTips(dressingRes.data);
      setSelfCareTips(selfCareRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDressingTips = async () => {
    try {
      const response = await axios.get(`${API_URL}/comfort/dressing-tips`, {
        headers: getAuthHeaders(),
        params: filters
      });
      setDressingTips(response.data);
    } catch (error) {
      console.error('Error fetching dressing tips:', error);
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

  return (
    <Layout>
      <div data-testid="comfort-advisor-page" className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="font-serif text-3xl font-semibold text-foreground">Comfort Advisor</h1>
          <p className="text-muted-foreground mt-1">Personalized dressing and self-care tips</p>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="dressing" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="dressing">
              <Shirt className="w-4 h-4 mr-2" />
              Dressing Tips
            </TabsTrigger>
            <TabsTrigger value="selfcare">
              <Sparkles className="w-4 h-4 mr-2" />
              Self-Care
            </TabsTrigger>
          </TabsList>

          {/* Dressing Tips Tab */}
          <TabsContent value="dressing" className="space-y-6">
            {/* Filters */}
            <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Flow Level</Label>
                    <Select
                      value={filters.flow_level}
                      onValueChange={(value) => setFilters({ ...filters, flow_level: value })}
                    >
                      <SelectTrigger data-testid="comfort-flow-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="light">Light</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="heavy">Heavy</SelectItem>
                        <SelectItem value="very_heavy">Very Heavy</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Period Day</Label>
                    <Select
                      value={filters.period_day.toString()}
                      onValueChange={(value) => setFilters({ ...filters, period_day: parseInt(value) })}
                    >
                      <SelectTrigger data-testid="comfort-day-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5, 6, 7].map(day => (
                          <SelectItem key={day} value={day.toString()}>Day {day}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Today's Activity</Label>
                    <Select
                      value={filters.activity}
                      onValueChange={(value) => setFilters({ ...filters, activity: value })}
                    >
                      <SelectTrigger data-testid="comfort-activity-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="normal">Normal Day</SelectItem>
                        <SelectItem value="work">Work/Office</SelectItem>
                        <SelectItem value="exercise">Exercise</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Dressing Tips */}
            <Card className="bg-gradient-to-r from-primary/10 to-secondary/10 border-none">
              <CardHeader>
                <CardTitle className="font-serif text-xl flex items-center gap-2">
                  <Shirt className="w-5 h-5 text-primary" />
                  What to Wear Today
                </CardTitle>
              </CardHeader>
              <CardContent>
                {dressingTips?.tips && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {dressingTips.tips.map((tip, i) => (
                      <div key={i} className="flex items-start gap-3 p-4 bg-background/50 rounded-xl">
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                          <Sparkles className="w-4 h-4 text-primary" />
                        </div>
                        <p className="text-foreground">{tip}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Self-Care Tab */}
          <TabsContent value="selfcare" className="space-y-6">
            {selfCareTips && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Hot Compress */}
                <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                  <CardHeader>
                    <CardTitle className="font-serif text-lg flex items-center gap-2">
                      <Sun className="w-5 h-5 text-orange-500" />
                      Hot Compress
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {selfCareTips.hot_compress.map((tip, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="text-orange-500">•</span>
                          <span className="text-muted-foreground">{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Cold Compress */}
                <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                  <CardHeader>
                    <CardTitle className="font-serif text-lg flex items-center gap-2">
                      <Moon className="w-5 h-5 text-blue-500" />
                      Cold Compress
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {selfCareTips.cold_compress.map((tip, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="text-blue-500">•</span>
                          <span className="text-muted-foreground">{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Yoga Poses */}
                <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                  <CardHeader>
                    <CardTitle className="font-serif text-lg flex items-center gap-2">
                      <Dumbbell className="w-5 h-5 text-purple-500" />
                      Yoga Poses
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {selfCareTips.yoga_poses.map((tip, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="text-purple-500">•</span>
                          <span className="text-muted-foreground">{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Hydration */}
                <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                  <CardHeader>
                    <CardTitle className="font-serif text-lg flex items-center gap-2">
                      <Droplets className="w-5 h-5 text-cyan-500" />
                      Hydration Tips
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-3">
                      {selfCareTips.hydration_tips.map((tip, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="text-cyan-500">•</span>
                          <span className="text-muted-foreground">{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>

                {/* Relaxation - Full Width */}
                <Card className="bg-gradient-to-r from-primary/10 to-secondary/10 border-none md:col-span-2">
                  <CardHeader>
                    <CardTitle className="font-serif text-lg flex items-center gap-2">
                      <Heart className="w-5 h-5 text-primary" />
                      Relaxation Techniques
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {selfCareTips.relaxation.map((tip, i) => (
                        <div key={i} className="flex items-start gap-3 p-3 bg-background/50 rounded-lg">
                          <Sparkles className="w-4 h-4 text-primary mt-0.5" />
                          <span className="text-sm text-foreground">{tip}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
};

export default ComfortAdvisor;
