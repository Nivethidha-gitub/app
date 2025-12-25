import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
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
import { Droplets, Plus, Clock, AlertTriangle, Check } from 'lucide-react';
import { format, parseISO } from 'date-fns';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PadFlowTracker = () => {
  const { getAuthHeaders } = useAuth();
  const [logs, setLogs] = useState([]);
  const [todayLogs, setTodayLogs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    change_time: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    flow_intensity: 'medium',
    blood_color: 'bright_red',
    has_clots: false,
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [logsRes, todayRes] = await Promise.all([
        axios.get(`${API_URL}/pad-logs`, { headers: getAuthHeaders() }),
        axios.get(`${API_URL}/pad-logs/today`, { headers: getAuthHeaders() })
      ]);
      setLogs(logsRes.data);
      setTodayLogs(todayRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/pad-logs`, formData, { headers: getAuthHeaders() });
      toast.success('Pad change logged!');
      setDialogOpen(false);
      fetchData();
      setFormData({
        change_time: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
        flow_intensity: 'medium',
        blood_color: 'bright_red',
        has_clots: false,
        notes: ''
      });
    } catch (error) {
      toast.error('Failed to log pad change');
    }
  };

  const getFlowColor = (intensity) => {
    const colors = {
      light: 'bg-green-100 text-green-600',
      medium: 'bg-amber-100 text-amber-600',
      heavy: 'bg-orange-100 text-orange-600',
      very_heavy: 'bg-red-100 text-red-600'
    };
    return colors[intensity] || colors.medium;
  };

  const getBloodColorLabel = (color) => {
    const labels = {
      bright_red: 'Bright Red',
      dark_red: 'Dark Red',
      brown: 'Brown',
      pink: 'Pink'
    };
    return labels[color] || color;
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
      <div data-testid="pad-tracker-page" className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-foreground">Pad & Flow Tracker</h1>
            <p className="text-muted-foreground mt-1">Log pad changes and track your flow patterns</p>
          </div>
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-full gap-2" data-testid="log-pad-btn">
                <Plus className="w-4 h-4" />
                Log Pad Change
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl">Log Pad Change</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="change_time">Change Time</Label>
                  <Input
                    id="change_time"
                    type="datetime-local"
                    value={formData.change_time}
                    onChange={(e) => setFormData({ ...formData, change_time: e.target.value })}
                    required
                    data-testid="pad-change-time"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Flow Intensity</Label>
                  <Select
                    value={formData.flow_intensity}
                    onValueChange={(value) => setFormData({ ...formData, flow_intensity: value })}
                  >
                    <SelectTrigger data-testid="pad-flow-select">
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
                  <Label>Blood Color</Label>
                  <Select
                    value={formData.blood_color}
                    onValueChange={(value) => setFormData({ ...formData, blood_color: value })}
                  >
                    <SelectTrigger data-testid="pad-color-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bright_red">Bright Red</SelectItem>
                      <SelectItem value="dark_red">Dark Red</SelectItem>
                      <SelectItem value="brown">Brown</SelectItem>
                      <SelectItem value="pink">Pink</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between p-4 bg-muted/50 rounded-xl">
                  <div>
                    <Label htmlFor="clots">Blood Clots?</Label>
                    <p className="text-sm text-muted-foreground">Notice any blood clots</p>
                  </div>
                  <Switch
                    id="clots"
                    checked={formData.has_clots}
                    onCheckedChange={(checked) => setFormData({ ...formData, has_clots: checked })}
                    data-testid="pad-clots-switch"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (optional)</Label>
                  <Textarea
                    id="notes"
                    placeholder="Any additional observations..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="resize-none"
                    data-testid="pad-notes-input"
                  />
                </div>

                <Button type="submit" className="w-full rounded-full" data-testid="pad-submit-btn">
                  Save Log
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Today's Summary */}
        {todayLogs && (
          <Card className={`border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] ${
            todayLogs.has_abnormal ? 'bg-red-50' : 'bg-card'
          }`}>
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                    todayLogs.has_abnormal ? 'bg-red-100' : 'bg-primary/20'
                  }`}>
                    <Droplets className={`w-7 h-7 ${
                      todayLogs.has_abnormal ? 'text-red-500' : 'text-primary'
                    }`} />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Today's Pad Changes</p>
                    <p className="font-serif text-2xl font-semibold text-foreground">
                      {todayLogs.count} changes
                    </p>
                  </div>
                </div>
                {todayLogs.has_abnormal && (
                  <div className="flex items-center gap-2 px-4 py-2 bg-red-100 rounded-full text-red-600">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="text-sm font-medium">Abnormal pattern detected</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Logs */}
        <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <CardHeader>
            <CardTitle className="font-serif text-xl">Recent Pad Changes</CardTitle>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Droplets className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg">No pad changes logged yet</p>
                <p className="text-sm mt-2">Start tracking to see patterns</p>
              </div>
            ) : (
              <div className="space-y-4">
                {logs.slice(0, 10).map((log) => (
                  <div
                    key={log.id}
                    className={`p-4 rounded-xl ${
                      log.is_abnormal ? 'bg-red-50 border border-red-200' : 'bg-muted/30'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Clock className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium text-foreground">
                            {format(parseISO(log.change_time), 'MMM d, h:mm a')}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {getBloodColorLabel(log.blood_color)}
                            {log.has_clots && ' • With clots'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs px-3 py-1 rounded-full ${getFlowColor(log.flow_intensity)}`}>
                          {log.flow_intensity.replace('_', ' ')}
                        </span>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Clock className="w-4 h-4" />
                          <span>Next: {log.next_change_suggestion}</span>
                        </div>
                      </div>
                    </div>
                    {log.notes && (
                      <p className="text-sm text-muted-foreground mt-2 pl-8">
                        {log.notes}
                      </p>
                    )}
                    {log.is_abnormal && (
                      <div className="flex items-center gap-2 mt-3 pl-8 text-red-600 text-sm">
                        <AlertTriangle className="w-4 h-4" />
                        <span>Consider consulting a healthcare provider if this continues</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tips Card */}
        <Card className="bg-gradient-to-r from-primary/10 to-secondary/10 border-none">
          <CardContent className="p-6">
            <h3 className="font-serif text-lg font-medium text-foreground mb-4">
              Pad Change Guidelines
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                  <Check className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Light Flow</p>
                  <p className="text-sm text-muted-foreground">Every 4-6 hours</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                  <Check className="w-4 h-4 text-amber-600" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Medium Flow</p>
                  <p className="text-sm text-muted-foreground">Every 3-4 hours</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
                  <Check className="w-4 h-4 text-orange-600" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Heavy Flow</p>
                  <p className="text-sm text-muted-foreground">Every 2-3 hours</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Very Heavy</p>
                  <p className="text-sm text-muted-foreground">Every 1-2 hours</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default PadFlowTracker;
