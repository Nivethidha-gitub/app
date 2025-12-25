import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Apple, Plus, TrendingUp, AlertCircle, Check, X } from 'lucide-react';
import { format } from 'date-fns';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const FoodIntake = () => {
  const { user, getAuthHeaders } = useAuth();
  const [intakes, setIntakes] = useState([]);
  const [dailyScore, setDailyScore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    meal_type: 'breakfast',
    food_items: '',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const [intakesRes, scoreRes] = await Promise.all([
        axios.get(`${API_URL}/food-intake?date=${today}`, { headers: getAuthHeaders() }),
        axios.get(`${API_URL}/food-intake/daily-score?date=${today}`, { headers: getAuthHeaders() })
      ]);
      setIntakes(intakesRes.data);
      setDailyScore(scoreRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const foodItems = formData.food_items.split(',').map(item => item.trim()).filter(Boolean);
      await axios.post(`${API_URL}/food-intake`, {
        ...formData,
        food_items: foodItems
      }, { headers: getAuthHeaders() });
      toast.success('Meal logged successfully!');
      setDialogOpen(false);
      fetchData();
      setFormData({
        date: format(new Date(), 'yyyy-MM-dd'),
        meal_type: 'breakfast',
        food_items: '',
        notes: ''
      });
    } catch (error) {
      toast.error('Failed to log meal');
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-amber-500';
    return 'text-red-500';
  };

  const getMealIcon = (type) => {
    const icons = {
      breakfast: '🌅',
      lunch: '☀️',
      dinner: '🌙',
      snack: '🍎'
    };
    return icons[type] || '🍽️';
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
      <div data-testid="food-intake-page" className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-foreground">Food Intake</h1>
            <p className="text-muted-foreground mt-1">Track your meals and get health recommendations</p>
          </div>
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-full gap-2" data-testid="log-meal-btn">
                <Plus className="w-4 h-4" />
                Log Meal
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl">Log Meal</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="date">Date</Label>
                    <Input
                      id="date"
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      required
                      data-testid="food-date-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Meal Type</Label>
                    <Select
                      value={formData.meal_type}
                      onValueChange={(value) => setFormData({ ...formData, meal_type: value })}
                    >
                      <SelectTrigger data-testid="food-meal-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="breakfast">Breakfast</SelectItem>
                        <SelectItem value="lunch">Lunch</SelectItem>
                        <SelectItem value="dinner">Dinner</SelectItem>
                        <SelectItem value="snack">Snack</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="food_items">Food Items</Label>
                  <Textarea
                    id="food_items"
                    placeholder="Enter foods separated by commas (e.g., oatmeal, banana, yogurt)"
                    value={formData.food_items}
                    onChange={(e) => setFormData({ ...formData, food_items: e.target.value })}
                    required
                    className="resize-none"
                    rows={3}
                    data-testid="food-items-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (optional)</Label>
                  <Input
                    id="notes"
                    placeholder="Any additional notes..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    data-testid="food-notes-input"
                  />
                </div>

                <Button type="submit" className="w-full rounded-full" data-testid="food-submit-btn">
                  Save Meal
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Daily Score Card */}
        <Card className="bg-gradient-to-r from-primary/10 to-secondary/10 border-none">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center">
                  <Apple className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Today's Health Score</p>
                  <p className={`font-serif text-4xl font-semibold ${
                    dailyScore?.average_score 
                      ? getScoreColor(dailyScore.average_score)
                      : 'text-foreground'
                  }`}>
                    {dailyScore?.average_score ?? '--'}/100
                  </p>
                </div>
              </div>
              <div className="flex-1 max-w-xs">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Meals logged: {dailyScore?.meals_logged || 0}</span>
                  <span className="text-muted-foreground">{dailyScore?.average_score || 0}%</span>
                </div>
                <Progress value={dailyScore?.average_score || 0} className="h-3" />
              </div>
            </div>
            
            {dailyScore?.recommendations?.length > 0 && (
              <div className="mt-6 pt-6 border-t border-border/50">
                <p className="text-sm font-medium text-foreground mb-3">Today's Recommendations:</p>
                <div className="flex flex-wrap gap-2">
                  {dailyScore.recommendations.map((rec, i) => (
                    <Badge key={i} variant="outline" className="bg-background/50">
                      {rec}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Today's Meals */}
        <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <CardHeader>
            <CardTitle className="font-serif text-xl">Today's Meals</CardTitle>
          </CardHeader>
          <CardContent>
            {intakes.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Apple className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg">No meals logged today</p>
                <p className="text-sm mt-2">Start logging to track your nutrition</p>
              </div>
            ) : (
              <div className="space-y-4">
                {intakes.map((intake) => (
                  <div
                    key={intake.id}
                    className="p-4 bg-muted/30 rounded-xl"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="text-2xl">{getMealIcon(intake.meal_type)}</span>
                        <div>
                          <p className="font-medium text-foreground capitalize">{intake.meal_type}</p>
                          <div className="flex flex-wrap gap-1 mt-2">
                            {intake.food_items.map((item, i) => (
                              <Badge key={i} variant="secondary" className="text-xs">
                                {item}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className={`text-2xl font-semibold ${getScoreColor(intake.health_score)}`}>
                          {intake.health_score}
                        </div>
                        <span className="text-sm text-muted-foreground">/100</span>
                      </div>
                    </div>
                    
                    {intake.recommendations?.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-border/50">
                        <div className="flex flex-wrap gap-2">
                          {intake.recommendations.map((rec, i) => (
                            <span key={i} className="text-xs text-muted-foreground flex items-center gap-1">
                              <TrendingUp className="w-3 h-3" />
                              {rec}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Food Tips */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-green-50 border-none">
            <CardHeader>
              <CardTitle className="font-serif text-lg flex items-center gap-2 text-green-700">
                <Check className="w-5 h-5" />
                Good for Your Cycle
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                {['Leafy greens', 'Salmon', 'Dark chocolate', 'Ginger', 'Bananas', 'Nuts', 'Yogurt', 'Berries'].map((food, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-green-700">
                    <Check className="w-3 h-3" />
                    {food}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-red-50 border-none">
            <CardHeader>
              <CardTitle className="font-serif text-lg flex items-center gap-2 text-red-700">
                <X className="w-5 h-5" />
                Limit During Period
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-2">
                {['Caffeine', 'Processed food', 'Alcohol', 'Salty food', 'Fried food', 'Red meat', 'Sugary drinks', 'Dairy'].map((food, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-red-700">
                    <X className="w-3 h-3" />
                    {food}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default FoodIntake;
