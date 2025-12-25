import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';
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
import { CalendarDays, Plus, Droplets, AlertCircle, TrendingUp } from 'lucide-react';
import { format, parseISO, isSameDay } from 'date-fns';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PeriodTracker = () => {
  const { getAuthHeaders } = useAuth();
  const [periods, setPeriods] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    start_date: format(new Date(), 'yyyy-MM-dd'),
    end_date: '',
    flow_level: 'medium',
    pain_level: 3
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [periodsRes, predictionRes] = await Promise.all([
        axios.get(`${API_URL}/periods`, { headers: getAuthHeaders() }),
        axios.get(`${API_URL}/periods/prediction`, { headers: getAuthHeaders() })
      ]);
      setPeriods(periodsRes.data);
      setPrediction(predictionRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/periods`, formData, { headers: getAuthHeaders() });
      toast.success('Period logged successfully!');
      setDialogOpen(false);
      fetchData();
      setFormData({
        start_date: format(new Date(), 'yyyy-MM-dd'),
        end_date: '',
        flow_level: 'medium',
        pain_level: 3
      });
    } catch (error) {
      toast.error('Failed to log period');
    }
  };

  const getPeriodDates = () => {
    const dates = [];
    periods.forEach(period => {
      const start = parseISO(period.start_date);
      dates.push({ date: start, type: 'period', flow: period.flow_level });
      if (period.end_date) {
        const end = parseISO(period.end_date);
        let current = new Date(start);
        while (current <= end) {
          if (!dates.some(d => isSameDay(d.date, current))) {
            dates.push({ date: new Date(current), type: 'period', flow: period.flow_level });
          }
          current.setDate(current.getDate() + 1);
        }
      }
    });
    return dates;
  };

  const periodDates = getPeriodDates();

  const modifiers = {
    period: periodDates.map(d => d.date),
    predicted: prediction?.next_period_date ? [parseISO(prediction.next_period_date)] : []
  };

  const modifiersStyles = {
    period: {
      backgroundColor: 'hsl(var(--primary) / 0.3)',
      borderRadius: '50%',
      color: 'hsl(var(--primary))'
    },
    predicted: {
      backgroundColor: 'hsl(var(--secondary) / 0.3)',
      borderRadius: '50%',
      color: 'hsl(var(--secondary))'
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
      <div data-testid="period-tracker-page" className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-foreground">Period Tracker</h1>
            <p className="text-muted-foreground mt-1">Track your cycle and predict your next period</p>
          </div>
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-full gap-2" data-testid="log-period-btn">
                <Plus className="w-4 h-4" />
                Log Period
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl">Log Period</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="start_date">Start Date</Label>
                    <Input
                      id="start_date"
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                      required
                      data-testid="period-start-date"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="end_date">End Date (optional)</Label>
                    <Input
                      id="end_date"
                      type="date"
                      value={formData.end_date}
                      onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                      data-testid="period-end-date"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Flow Level</Label>
                  <Select
                    value={formData.flow_level}
                    onValueChange={(value) => setFormData({ ...formData, flow_level: value })}
                  >
                    <SelectTrigger data-testid="period-flow-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">Light</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="heavy">Heavy</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Pain Level: {formData.pain_level}</Label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={formData.pain_level}
                    onChange={(e) => setFormData({ ...formData, pain_level: parseInt(e.target.value) })}
                    className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                    data-testid="period-pain-slider"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Minimal</span>
                    <span>Severe</span>
                  </div>
                </div>

                <Button type="submit" className="w-full rounded-full" data-testid="period-submit-btn">
                  Save Period
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Prediction Card */}
        {prediction?.next_period_date && (
          <Card className="bg-gradient-to-r from-primary/10 to-secondary/10 border-none">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-primary/20 flex items-center justify-center">
                    <CalendarDays className="w-7 h-7 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Next Period Expected</p>
                    <p className="font-serif text-2xl font-semibold text-foreground">
                      {format(parseISO(prediction.next_period_date), 'MMMM d, yyyy')}
                    </p>
                  </div>
                </div>
                <div className="flex gap-6 text-center">
                  <div>
                    <p className="text-2xl font-semibold text-foreground">{prediction.cycle_length}</p>
                    <p className="text-xs text-muted-foreground">Cycle Days</p>
                  </div>
                  <div>
                    <p className="text-2xl font-semibold text-foreground">{prediction.average_cycle_length}</p>
                    <p className="text-xs text-muted-foreground">Avg Cycle</p>
                  </div>
                  {prediction.is_irregular && (
                    <div className="flex items-center gap-1 text-amber-500">
                      <AlertCircle className="w-4 h-4" />
                      <span className="text-xs">Irregular</span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Calendar and History */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar */}
          <Card className="lg:col-span-2 bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <CardHeader>
              <CardTitle className="font-serif text-xl">Cycle Calendar</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-center">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  modifiers={modifiers}
                  modifiersStyles={modifiersStyles}
                  className="rounded-xl"
                />
              </div>
              <div className="flex items-center justify-center gap-6 mt-6">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-primary/30"></div>
                  <span className="text-sm text-muted-foreground">Period Days</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-secondary/30"></div>
                  <span className="text-sm text-muted-foreground">Predicted</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Periods */}
          <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <CardHeader>
              <CardTitle className="font-serif text-xl">Recent Periods</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {periods.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Droplets className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No periods logged yet</p>
                </div>
              ) : (
                periods.slice(0, 5).map((period) => (
                  <div
                    key={period.id}
                    className="p-4 bg-muted/30 rounded-xl space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">
                        {format(parseISO(period.start_date), 'MMM d, yyyy')}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        period.flow_level === 'heavy' ? 'bg-red-100 text-red-600' :
                        period.flow_level === 'medium' ? 'bg-amber-100 text-amber-600' :
                        'bg-green-100 text-green-600'
                      }`}>
                        {period.flow_level}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>Pain: {period.pain_level}/5</span>
                      {period.end_date && (
                        <span>
                          Duration: {Math.ceil((parseISO(period.end_date) - parseISO(period.start_date)) / (1000 * 60 * 60 * 24)) + 1} days
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default PeriodTracker;
