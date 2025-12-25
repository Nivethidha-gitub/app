import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Heart, Plus, AlertTriangle, TrendingUp, Utensils, Check } from 'lucide-react';
import { format } from 'date-fns';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PCOSGuidance = () => {
  const { user, getAuthHeaders } = useAuth();
  const [symptoms, setSymptoms] = useState([]);
  const [dietPlan, setDietPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    acne: 0,
    hair_fall: 0,
    irregular_cycle: false,
    weight_gain: false,
    stress_level: 0,
    sleep_quality: 3
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [symptomsRes, dietRes] = await Promise.all([
        axios.get(`${API_URL}/pcos-symptoms`, { headers: getAuthHeaders() }),
        axios.get(`${API_URL}/pcos-symptoms/weekly-plan`, { headers: getAuthHeaders() })
      ]);
      setSymptoms(symptomsRes.data);
      setDietPlan(dietRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/pcos-symptoms`, formData, { headers: getAuthHeaders() });
      toast.success('Symptoms logged successfully!');
      setDialogOpen(false);
      fetchData();
      setFormData({
        date: format(new Date(), 'yyyy-MM-dd'),
        acne: 0,
        hair_fall: 0,
        irregular_cycle: false,
        weight_gain: false,
        stress_level: 0,
        sleep_quality: 3
      });
    } catch (error) {
      toast.error('Failed to log symptoms');
    }
  };

  const getRiskColor = (level) => {
    const colors = {
      low: 'bg-green-100 text-green-700',
      moderate: 'bg-amber-100 text-amber-700',
      high: 'bg-red-100 text-red-700'
    };
    return colors[level] || colors.low;
  };

  const latestSymptom = symptoms[0];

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
      <div data-testid="pcos-guidance-page" className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-foreground">PCOS/PCOD Guidance</h1>
            <p className="text-muted-foreground mt-1">Track symptoms and get personalized recommendations</p>
          </div>
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-full gap-2" data-testid="log-symptoms-btn">
                <Plus className="w-4 h-4" />
                Log Symptoms
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl">Log PCOS Symptoms</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                    data-testid="pcos-date-input"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Acne Severity: {formData.acne}</Label>
                    <input
                      type="range"
                      min="0"
                      max="5"
                      value={formData.acne}
                      onChange={(e) => setFormData({ ...formData, acne: parseInt(e.target.value) })}
                      className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                      data-testid="pcos-acne-slider"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Hair Fall: {formData.hair_fall}</Label>
                    <input
                      type="range"
                      min="0"
                      max="5"
                      value={formData.hair_fall}
                      onChange={(e) => setFormData({ ...formData, hair_fall: parseInt(e.target.value) })}
                      className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                      data-testid="pcos-hairfall-slider"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Stress Level: {formData.stress_level}</Label>
                    <input
                      type="range"
                      min="0"
                      max="5"
                      value={formData.stress_level}
                      onChange={(e) => setFormData({ ...formData, stress_level: parseInt(e.target.value) })}
                      className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                      data-testid="pcos-stress-slider"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Sleep Quality: {formData.sleep_quality}</Label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={formData.sleep_quality}
                      onChange={(e) => setFormData({ ...formData, sleep_quality: parseInt(e.target.value) })}
                      className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                      data-testid="pcos-sleep-slider"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-xl">
                  <Label htmlFor="irregular">Irregular Cycle?</Label>
                  <Switch
                    id="irregular"
                    checked={formData.irregular_cycle}
                    onCheckedChange={(checked) => setFormData({ ...formData, irregular_cycle: checked })}
                    data-testid="pcos-irregular-switch"
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-xl">
                  <Label htmlFor="weight">Recent Weight Gain?</Label>
                  <Switch
                    id="weight"
                    checked={formData.weight_gain}
                    onCheckedChange={(checked) => setFormData({ ...formData, weight_gain: checked })}
                    data-testid="pcos-weight-switch"
                  />
                </div>

                <Button type="submit" className="w-full rounded-full" data-testid="pcos-submit-btn">
                  Save Symptoms
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Current Status */}
        {latestSymptom && (
          <Card className={`border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] ${
            latestSymptom.risk_level === 'high' ? 'bg-red-50' :
            latestSymptom.risk_level === 'moderate' ? 'bg-amber-50' :
            'bg-green-50'
          }`}>
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                    latestSymptom.risk_level === 'high' ? 'bg-red-200' :
                    latestSymptom.risk_level === 'moderate' ? 'bg-amber-200' :
                    'bg-green-200'
                  }`}>
                    <Heart className={`w-7 h-7 ${
                      latestSymptom.risk_level === 'high' ? 'text-red-600' :
                      latestSymptom.risk_level === 'moderate' ? 'text-amber-600' :
                      'text-green-600'
                    }`} />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Latest Assessment</p>
                    <p className="font-serif text-2xl font-semibold text-foreground capitalize">
                      {latestSymptom.risk_level} Risk
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(latestSymptom.date), 'MMMM d, yyyy')}
                    </p>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {latestSymptom.recommendations.slice(0, 3).map((rec, i) => (
                    <Badge 
                      key={i} 
                      variant="outline" 
                      className={getRiskColor(latestSymptom.risk_level)}
                    >
                      {rec.substring(0, 50)}...
                    </Badge>
                  ))}
                </div>
              </div>

              {latestSymptom.risk_level === 'high' && (
                <div className="mt-4 pt-4 border-t border-red-200 flex items-center gap-2 text-red-700">
                  <AlertTriangle className="w-5 h-5" />
                  <span className="font-medium">Consider consulting a healthcare provider</span>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="recommendations" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
            <TabsTrigger value="diet">Weekly Diet Plan</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          {/* Recommendations Tab */}
          <TabsContent value="recommendations" className="space-y-6">
            {latestSymptom?.recommendations && (
              <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <CardHeader>
                  <CardTitle className="font-serif text-xl flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    Personalized Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {latestSymptom.recommendations.map((rec, i) => (
                      <div key={i} className="flex items-start gap-3 p-4 bg-muted/30 rounded-xl">
                        <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Check className="w-3 h-3 text-primary" />
                        </div>
                        <p className="text-foreground">{rec}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Diet Plan Tab */}
          <TabsContent value="diet" className="space-y-6">
            {dietPlan && (
              <>
                <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                  <CardHeader>
                    <CardTitle className="font-serif text-xl flex items-center gap-2">
                      <Utensils className="w-5 h-5 text-primary" />
                      Weekly PCOS-Friendly Diet Plan
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {Object.entries(dietPlan.diet_plan).map(([day, meals]) => (
                        <Card key={day} className="bg-muted/30 border-none">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-base font-medium">{day}</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-3 text-sm">
                            <div>
                              <p className="text-xs text-muted-foreground uppercase">Breakfast</p>
                              <p className="text-foreground">{meals.breakfast}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground uppercase">Lunch</p>
                              <p className="text-foreground">{meals.lunch}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground uppercase">Dinner</p>
                              <p className="text-foreground">{meals.dinner}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground uppercase">Snacks</p>
                              <p className="text-foreground">{meals.snacks.join(', ')}</p>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-r from-primary/10 to-secondary/10 border-none">
                  <CardHeader>
                    <CardTitle className="font-serif text-lg">General Tips</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {dietPlan.general_tips.map((tip, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-primary mt-0.5" />
                          <span className="text-sm text-foreground">{tip}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-6">
            <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <CardHeader>
                <CardTitle className="font-serif text-xl">Symptom History</CardTitle>
              </CardHeader>
              <CardContent>
                {symptoms.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Heart className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg">No symptoms logged yet</p>
                    <p className="text-sm mt-2">Start tracking to monitor your PCOS</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {symptoms.map((symptom) => (
                      <div key={symptom.id} className="p-4 bg-muted/30 rounded-xl">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <div>
                            <p className="font-medium text-foreground">
                              {format(new Date(symptom.date), 'MMMM d, yyyy')}
                            </p>
                            <div className="flex flex-wrap gap-2 mt-2 text-sm text-muted-foreground">
                              <span>Acne: {symptom.acne}/5</span>
                              <span>•</span>
                              <span>Hair Fall: {symptom.hair_fall}/5</span>
                              <span>•</span>
                              <span>Stress: {symptom.stress_level}/5</span>
                              <span>•</span>
                              <span>Sleep: {symptom.sleep_quality}/5</span>
                            </div>
                          </div>
                          <Badge className={getRiskColor(symptom.risk_level)}>
                            {symptom.risk_level} risk
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
};

export default PCOSGuidance;
