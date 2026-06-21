'use client';

import { AdminLayout } from '@/components/AdminLayout';
import { useState, useEffect } from 'react';
import { Lead } from '@/lib/db';

export default function CanvassingDashboard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [scraping, setScraping] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');

  // Lead Finder states
  const [scanCity, setScanCity] = useState<'Surabaya' | 'Sidoarjo' | 'Gresik'>('Surabaya');
  const [scanCategory, setScanCategory] = useState<'wedding_organizer' | 'dinas_government' | 'corporate' | 'school'>('wedding_organizer');
  
  // Selected Lead Drawer states
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [campaignType, setCampaignType] = useState('kemitraan_wo');
  const [generatedMessage, setGeneratedMessage] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [customBrief, setCustomBrief] = useState('');
  const [canvassingLogs, setCanvassingLogs] = useState<any[]>([]);

  // Manual Add Lead states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadCategory, setNewLeadCategory] = useState<'wedding_organizer' | 'dinas_government' | 'corporate' | 'school'>('wedding_organizer');
  const [newLeadCity, setNewLeadCity] = useState<'Surabaya' | 'Sidoarjo' | 'Gresik'>('Surabaya');
  const [newLeadPhone, setNewLeadPhone] = useState('');
  const [newLeadInstagram, setNewLeadInstagram] = useState('');
  const [newLeadEmail, setNewLeadEmail] = useState('');
  const [newLeadAddress, setNewLeadAddress] = useState('');
  const [newLeadNotes, setNewLeadNotes] = useState('');
  const [newLeadMapsUrl, setNewLeadMapsUrl] = useState('');
  const [isAutoFilling, setIsAutoFilling] = useState(false);
 
  // Contact Verification & Inline Edit States
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [editPhone, setEditPhone] = useState('');
  const [editInstagram, setEditInstagram] = useState('');

  const fetchLeadLogs = async (leadId: string) => {
    try {
      const res = await fetch(`/api/canvassing/logs?leadId=${leadId}`);
      const data = await res.json();
      if (data.success) {
        setCanvassingLogs(data.data);
      }
    } catch (err) {
      console.error('Error fetching canvassing logs:', err);
    }
  };

  // Populate edit states when lead is selected
  useEffect(() => {
    if (selectedLead) {
      setEditPhone(selectedLead.phone || '');
      setEditInstagram(selectedLead.instagram || '');
      setIsEditingContact(false);
      fetchLeadLogs(selectedLead.id);
    }
  }, [selectedLead]);

  // Toggle Phone Verification status
  const togglePhoneVerification = async () => {
    if (!selectedLead) return;
    const newStatus = !selectedLead.phoneVerified;
    try {
      const res = await fetch('/api/canvassing/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...selectedLead, phoneVerified: newStatus })
      });
      const data = await res.json();
      if (data.success) {
        setLeads(prev => prev.map(l => l.id === selectedLead.id ? data.data : l));
        setSelectedLead(data.data);
        triggerToast(newStatus ? 'WhatsApp berhasil terverifikasi! ✅' : 'Verifikasi WhatsApp dicabut.');
      }
    } catch (err) {
      console.error(err);
      triggerToast('Gagal mengubah status verifikasi WhatsApp.');
    }
  };

  // Toggle Instagram Verification status
  const toggleInstagramVerification = async () => {
    if (!selectedLead) return;
    const newStatus = !selectedLead.instagramVerified;
    try {
      const res = await fetch('/api/canvassing/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...selectedLead, instagramVerified: newStatus })
      });
      const data = await res.json();
      if (data.success) {
        setLeads(prev => prev.map(l => l.id === selectedLead.id ? data.data : l));
        setSelectedLead(data.data);
        triggerToast(newStatus ? 'Instagram berhasil terverifikasi! 📸' : 'Verifikasi Instagram dicabut.');
      }
    } catch (err) {
      console.error(err);
      triggerToast('Gagal mengubah status verifikasi Instagram.');
    }
  };

  // Save Contact updates
  const handleSaveContactEdit = async () => {
    if (!selectedLead) return;
    if (!editPhone.trim()) {
      triggerToast('Nomor WhatsApp tidak boleh kosong!');
      return;
    }
    
    try {
      const res = await fetch('/api/canvassing/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...selectedLead,
          phone: editPhone,
          instagram: editInstagram
        })
      });
      const data = await res.json();
      if (data.success) {
        setLeads(prev => prev.map(l => l.id === selectedLead.id ? data.data : l));
        setSelectedLead(data.data);
        setIsEditingContact(false);
        triggerToast('Kontak berhasil diperbarui! 💾');
      }
    } catch (err) {
      console.error(err);
      triggerToast('Gagal menyimpan perubahan kontak.');
    }
  };

  // Fetch leads
  const fetchLeads = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/canvassing/leads');
      const data = await res.json();
      if (data.success) {
        setLeads(data.data);
      }
    } catch (err) {
      console.error('Error fetching leads:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  // Update campaign selection based on lead category when drawer opens
  useEffect(() => {
    if (selectedLead) {
      if (selectedLead.category === 'wedding_organizer' || selectedLead.category === 'event_organizer') {
        setCampaignType('kemitraan_wo');
      } else if (selectedLead.category === 'dinas_government') {
        setCampaignType('catering_kantor');
      } else if (selectedLead.category === 'corporate') {
        setCampaignType('gathering_corporate');
      } else {
        setCampaignType('default_outreach');
      }
      setGeneratedMessage('');
      setCustomBrief('');
    }
  }, [selectedLead]);

  // Submit manual new prospect
  const handleAddLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName.trim() || !newLeadPhone.trim()) {
      alert('Nama prospek dan nomor telepon wajib diisi.');
      return;
    }
    try {
      const res = await fetch('/api/canvassing/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newLeadName,
          category: newLeadCategory,
          city: newLeadCity,
          phone: newLeadPhone,
          instagram: newLeadInstagram,
          email: newLeadEmail,
          address: newLeadAddress,
          notes: newLeadNotes
        })
      });
      const data = await res.json();
      if (data.success) {
        triggerToast('Prospek baru berhasil ditambahkan! ➕');
        fetchLeads(); // Reload pipeline list
        setIsAddModalOpen(false);
        // Reset form inputs
        setNewLeadName('');
        setNewLeadPhone('');
        setNewLeadInstagram('');
        setNewLeadEmail('');
        setNewLeadAddress('');
        setNewLeadNotes('');
        setNewLeadMapsUrl('');
      } else {
        alert(data.error || 'Gagal menambahkan prospek baru.');
      }
    } catch (err) {
      console.error('Error adding lead:', err);
      alert('Terjadi kesalahan koneksi saat mengirim data.');
    }
  };

  // Auto-Fill prospect details from Google Maps URL
  const handleAutoFill = async () => {
    if (!newLeadMapsUrl.trim()) {
      alert('Silakan masukkan link Google Maps terlebih dahulu.');
      return;
    }
    setIsAutoFilling(true);
    try {
      const res = await fetch('/api/canvassing/auto-fill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: newLeadMapsUrl })
      });
      const data = await res.json();
      if (data.success && data.data) {
        const { name, phone, instagram, email, address, city, category, notes, message } = data.data;
        if (name) setNewLeadName(name);
        if (phone) setNewLeadPhone(phone);
        if (instagram) setNewLeadInstagram(instagram);
        if (email) setNewLeadEmail(email);
        if (address) setNewLeadAddress(address);
        if (city) setNewLeadCity(city);
        if (category) setNewLeadCategory(category);
        if (notes) setNewLeadNotes(notes);
        
        triggerToast(message || 'Data prospek berhasil diisi otomatis! ⚡');
      } else {
        alert(data.error || 'Gagal memproses link Google Maps.');
      }
    } catch (err) {
      console.error('Error auto-filling lead:', err);
      alert('Terjadi kesalahan koneksi saat memproses link Google Maps.');
    } finally {
      setIsAutoFilling(false);
    }
  };

  // Trigger simulated scraper
  const handleScrape = async () => {
    try {
      setScraping(true);
      const res = await fetch('/api/canvassing/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city: scanCity, category: scanCategory })
      });
      const data = await res.json();
      if (data.success) {
        triggerToast(data.message);
        fetchLeads(); // reload
      } else {
        triggerToast('Gagal memindai prospek baru.');
      }
    } catch (err) {
      console.error(err);
      triggerToast('Terjadi kesalahan koneksi scraper.');
    } finally {
      setScraping(false);
    }
  };

  // Generate AI copywriter message
  const handleGenerateMessage = async () => {
    if (!selectedLead) return;
    try {
      setGenerating(true);
      const res = await fetch('/api/canvassing/generate-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId: selectedLead.id, campaignType, customBrief })
      });
      const data = await res.json();
      if (data.success) {
        setGeneratedMessage(data.data.message);
      } else {
        triggerToast('Gagal memproduksi draf pesan AI.');
      }
    } catch (err) {
      console.error(err);
      triggerToast('Gagal menghubungi AI Writer.');
    } finally {
      setGenerating(false);
    }
  };

  // Update lead status
  const handleUpdateStatus = async (leadId: string, newStatus: Lead['status']) => {
    const targetLead = leads.find(l => l.id === leadId);
    if (!targetLead) return;

    try {
      const res = await fetch('/api/canvassing/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...targetLead, status: newStatus })
      });
      const data = await res.json();
      if (data.success) {
        // update local list
        setLeads(prev => prev.map(l => l.id === leadId ? data.data : l));
        if (selectedLead && selectedLead.id === leadId) {
          setSelectedLead(data.data);
        }
      }
    } catch (err) {
      console.error('Error updating lead status:', err);
    }
  };

  // Delete lead
  const handleDeleteLead = async (leadId: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus prospek ini?')) return;
    try {
      const res = await fetch(`/api/canvassing/leads?id=${leadId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        triggerToast('Prospek berhasil dihapus.');
        setLeads(prev => prev.filter(l => l.id !== leadId));
        if (selectedLead?.id === leadId) {
          setDrawerOpen(false);
          setSelectedLead(null);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Toast trigger utility
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
    }, 4000);
  };

  // Copy to clipboard
  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedMessage);
    triggerToast('Pesan berhasil disalin ke clipboard! 📋');
  };

  // Send WhatsApp Web
  const sendWhatsApp = async () => {
    if (!selectedLead) return;
    
    // Format phone number to international standard (remove starting 0 and prefix with 62)
    let formattedPhone = selectedLead.phone.replace(/[^0-9]/g, '');
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '62' + formattedPhone.substring(1);
    }

    const waUrl = `https://api.whatsapp.com/send?phone=${formattedPhone}&text=${encodeURIComponent(generatedMessage || 'Halo!')}`;
    
    // Open WhatsApp Web tab synchronously to bypass browser pop-up blocker
    window.open(waUrl, '_blank');

    // Save canvassing log
    try {
      await fetch('/api/canvassing/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: selectedLead.id,
          messageSent: generatedMessage,
          channel: 'whatsapp'
        })
      });
      fetchLeadLogs(selectedLead.id);
    } catch (err) {
      console.error('[Canvassing Log Write Error]', err);
    }

    // Update status to contacted asynchronously in the background
    if (selectedLead.status === 'new') {
      handleUpdateStatus(selectedLead.id, 'contacted').catch(err => console.error(err));
    }

    triggerToast('WhatsApp Web berhasil dibuka. Status prospek diubah menjadi Hubungi.');
  };

  // Send Instagram DM
  const sendInstagramDM = async () => {
    if (!selectedLead || !selectedLead.instagram) return;
    
    // Copy the generated message to clipboard
    navigator.clipboard.writeText(generatedMessage || 'Halo!');

    // Open Instagram profile
    const igUrl = `https://instagram.com/${selectedLead.instagram}`;
    window.open(igUrl, '_blank');

    // Save canvassing log
    try {
      await fetch('/api/canvassing/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId: selectedLead.id,
          messageSent: generatedMessage,
          channel: 'instagram'
        })
      });
      fetchLeadLogs(selectedLead.id);
    } catch (err) {
      console.error('[Canvassing Log Write Error]', err);
    }

    // Update status to contacted asynchronously in the background
    if (selectedLead.status === 'new') {
      handleUpdateStatus(selectedLead.id, 'contacted').catch(err => console.error(err));
    }

    triggerToast('Pesan disalin! Silakan klik tombol Message di profil Instagram prospek dan tempel (paste) pesannya.');
  };

  // Calculations for stats
  const totalLeads = leads.length;
  const contactedLeads = leads.filter(l => l.status === 'contacted').length;
  const interestedLeads = leads.filter(l => l.status === 'interested').length;
  const dealLeads = leads.filter(l => l.status === 'deal').length;
  const conversionRate = totalLeads > 0 ? ((dealLeads / totalLeads) * 100).toFixed(1) : '0';

  // Filters
  const filteredLeads = leads.filter(lead => {
    const matchesSearch = lead.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (lead.notes && lead.notes.toLowerCase().includes(searchTerm.toLowerCase())) ||
                          lead.phone.includes(searchTerm);
    const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || lead.category === categoryFilter;
    const matchesCity = cityFilter === 'all' || lead.city === cityFilter;
    return matchesSearch && matchesStatus && matchesCategory && matchesCity;
  });

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      wedding_organizer: 'Wedding Organizer',
      event_organizer: 'Event Organizer',
      dinas_government: 'Dinas/Instansi',
      corporate: 'Perusahaan B2B',
      school: 'Sekolah/Univ',
      family: 'Keluarga'
    };
    return labels[category] || category;
  };

  const getStatusBadgeClass = (status: Lead['status']) => {
    const classes: Record<Lead['status'], string> = {
      new: 'bg-blue-50 text-blue-700 border-blue-100',
      contacted: 'bg-amber-50 text-amber-700 border-amber-100',
      interested: 'bg-purple-50 text-purple-700 border-purple-100',
      deal: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      rejected: 'bg-gray-50 text-gray-500 border-gray-100'
    };
    return classes[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status: Lead['status']) => {
    const labels: Record<Lead['status'], string> = {
      new: 'Baru (Cold)',
      contacted: 'Dihubungi',
      interested: 'Tertarik',
      deal: 'Goal (Deal)',
      rejected: 'Ditolak'
    };
    return labels[status] || status;
  };

  return (
    <AdminLayout title="AI Sales Canvassing Engine">
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-6 right-6 z-50 bg-primary border-l-4 border-gold text-white px-5 py-4 rounded-2xl shadow-xl flex items-center gap-3 animate-fade-in transition-all max-w-sm">
          <span>🎯</span>
          <p className="text-xs font-medium">{toastMessage}</p>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total Prospek</p>
          <h4 className="text-2xl font-bold text-primary mt-1">{totalLeads}</h4>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Sudah Hubungi</p>
          <h4 className="text-2xl font-bold text-amber-600 mt-1">{contactedLeads}</h4>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Tertarik</p>
          <h4 className="text-2xl font-bold text-purple-600 mt-1">{interestedLeads}</h4>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Deal Terkunci</p>
          <h4 className="text-2xl font-bold text-emerald-600 mt-1">{dealLeads}</h4>
        </div>
        <div className="col-span-2 md:col-span-1 bg-gradient-to-br from-primary to-primaryHover rounded-3xl p-5 text-white shadow-sm flex flex-col justify-between">
          <p className="text-[10px] font-bold text-ivory/70 uppercase tracking-wider">Tingkat Konversi</p>
          <h4 className="text-2xl font-bold text-gold mt-1">{conversionRate}%</h4>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Lead Finder Scraper Panel */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm h-fit">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-2xl">📡</span>
            <div>
              <h3 className="text-lg font-serif font-bold text-primary">Lead Finder AI</h3>
              <p className="text-xs text-gray-400 font-light">Cari database instansi & EO secara otomatis.</p>
            </div>
          </div>

          <div className="space-y-4 mt-6">
            <div>
              <label className="text-xs font-semibold text-gray-500 block mb-2">Target Kota</label>
              <div className="grid grid-cols-3 gap-2">
                {(['Surabaya', 'Sidoarjo', 'Gresik'] as const).map(city => (
                  <button
                    key={city}
                    onClick={() => setScanCity(city)}
                    className={`py-2 px-3 text-xs font-semibold rounded-2xl border transition-all ${
                      scanCity === city 
                        ? 'bg-gold/15 border-gold text-primary' 
                        : 'bg-gray-50 border-gray-100 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 block mb-2">Target Kategori Industri</label>
              <select
                value={scanCategory}
                onChange={(e) => setScanCategory(e.target.value as any)}
                className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3 text-xs font-medium text-gray-700 focus:outline-none focus:ring-1 focus:ring-gold"
              >
                <option value="wedding_organizer">Wedding Organizer (WO)</option>
                <option value="dinas_government">Dinas / Instansi Kedinasan</option>
                <option value="corporate">Perusahaan (Corporate B2B)</option>
                <option value="school">Sekolah & Universitas</option>
              </select>
            </div>

            {scraping ? (
              <div className="bg-gray-50 border border-dashed border-gold/40 rounded-3xl p-5 text-center flex flex-col items-center justify-center gap-3 animate-pulse">
                <div className="relative w-12 h-12 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-4 border-gold/20 border-t-gold animate-spin"></div>
                  <span className="text-xl">🔍</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-primary">Mencari di database prospek lokal...</p>
                  <p className="text-[10px] text-gray-400 mt-1">Menyaring kontak yang belum terhubung...</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  onClick={handleScrape}
                  className="w-full bg-gold hover:bg-goldHover text-primary font-bold py-4 rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 text-xs"
                >
                  <span>🚀</span> Muat Prospek Kemitraan
                </button>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    (scanCategory === 'wedding_organizer' ? 'Wedding Organizer' : 
                     scanCategory === 'dinas_government' ? 'Kantor Dinas Pemerintah' : 
                     scanCategory === 'corporate' ? 'Perusahaan Kantor' : 'Sekolah SMA Universitas') + ' ' + scanCity
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200/50 font-bold py-3 rounded-2xl transition-all flex items-center justify-center gap-2 text-xs shadow-sm"
                >
                  <span>🌐</span> Cari Prospek di Google Maps
                </a>
              </div>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-gray-100 text-[11px] text-gray-400 font-light leading-relaxed">
            💡 <strong>Strategi:</strong> Filter target dinas sangat efektif untuk paket prasmanan rapat, sedangkan Wedding Organizer sangat prospektif untuk pesanan gubukan massal dengan sistem komisi.
          </div>
        </div>

        {/* Right Column: CRM Leads Pipeline Database */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100">
            <div>
              <h3 className="text-lg font-serif font-bold text-primary">Database & Pipeline Prospek</h3>
              <p className="text-[10px] text-gray-400 font-light mt-0.5">Kelola dan hubungi prospek kemitraan B2B Anda.</p>
            </div>
            
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                onClick={() => {
                  setNewLeadCategory(scanCategory);
                  setNewLeadCity(scanCity);
                  setIsAddModalOpen(true);
                }}
                className="bg-primary hover:bg-primaryHover text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 shrink-0"
              >
                <span>➕</span> Tambah Prospek
              </button>
              
              {/* Search Input */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Cari prospek..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-gray-50 border border-gray-100 rounded-2xl pl-10 pr-4 py-2.5 text-xs w-full sm:w-56 focus:outline-none focus:ring-1 focus:ring-gold"
                />
                <span className="absolute left-3.5 top-2.5 text-gray-400 text-xs">🔍</span>
              </div>
            </div>
          </div>

          {/* Filtering row */}
          <div className="grid grid-cols-3 gap-3 mb-6 bg-gray-50 p-3 rounded-2xl">
            <div>
              <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-white border border-gray-200/50 rounded-xl px-2 py-1.5 text-[11px] font-medium text-gray-700"
              >
                <option value="all">Semua Status</option>
                <option value="new">Baru (Cold)</option>
                <option value="contacted">Dihubungi</option>
                <option value="interested">Tertarik</option>
                <option value="deal">Goal (Deal)</option>
                <option value="rejected">Ditolak</option>
              </select>
            </div>

            <div>
              <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Kategori</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full bg-white border border-gray-200/50 rounded-xl px-2 py-1.5 text-[11px] font-medium text-gray-700"
              >
                <option value="all">Semua Kategori</option>
                <option value="wedding_organizer">Wedding Organizer</option>
                <option value="dinas_government">Dinas/Instansi</option>
                <option value="corporate">B2B Corporate</option>
                <option value="school">Sekolah/Univ</option>
              </select>
            </div>

            <div>
              <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Kota</label>
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="w-full bg-white border border-gray-200/50 rounded-xl px-2 py-1.5 text-[11px] font-medium text-gray-700"
              >
                <option value="all">Semua Kota</option>
                <option value="Surabaya">Surabaya</option>
                <option value="Sidoarjo">Sidoarjo</option>
                <option value="Gresik">Gresik</option>
              </select>
            </div>
          </div>

          {loading ? (
            <p className="text-center py-20 text-xs text-gray-400">Sedang mengambil database prospek...</p>
          ) : filteredLeads.length === 0 ? (
            <div className="text-center py-20 bg-gray-50/50 rounded-3xl border border-dashed border-gray-200">
              <span className="text-3xl block mb-2">📁</span>
              <p className="text-xs font-semibold text-gray-500">Tidak ada prospek ditemukan</p>
              <p className="text-[10px] text-gray-400 mt-1">Coba sesuaikan filter atau gunakan Lead Finder AI untuk mencari kontak baru.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#04342C] text-white text-sm font-bold uppercase tracking-wider">
                    <th className="py-4 px-5 rounded-l-xl">Nama Prospek</th>
                    <th className="py-4 px-5">Kategori & Lokasi</th>
                    <th className="py-4 px-5 text-center">Status</th>
                    <th className="py-4 px-5 rounded-r-xl text-right">Outreach</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredLeads.map(lead => (
                    <tr 
                      key={lead.id} 
                      className={`text-sm hover:bg-gray-50/80 transition-colors cursor-pointer group`}
                      onClick={() => {
                        setSelectedLead(lead);
                        setDrawerOpen(true);
                      }}
                    >
                      <td className="py-4 px-5 font-bold text-primary group-hover:text-goldHover">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>{lead.name}</span>
                          {lead.phoneVerified && (
                            <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-600 px-1 py-0.2 rounded text-[10px] font-bold border border-emerald-200 uppercase tracking-wider scale-90 origin-left">
                              WA ✓
                            </span>
                          )}
                          {lead.instagramVerified && (
                            <span className="inline-flex items-center gap-0.5 bg-purple-50 text-purple-600 px-1 py-0.2 rounded text-[10px] font-bold border border-purple-200 uppercase tracking-wider scale-90 origin-left">
                              IG ✓
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal text-gray-400 mt-1">
                          <span className="flex items-center gap-0.5">
                            📞 {lead.phone}
                            {lead.phoneVerified ? (
                              <span className="text-emerald-500 font-bold" title="WhatsApp Terverifikasi">✓</span>
                            ) : (
                              <span className="text-amber-500 font-bold" title="Belum Terverifikasi">⚠️</span>
                            )}
                          </span>
                          {lead.instagram && (
                            <span className="flex items-center gap-0.5">
                              📸 @{lead.instagram}
                              {lead.instagramVerified ? (
                                <span className="text-purple-500 font-bold" title="Instagram Terverifikasi">✓</span>
                              ) : (
                                <span className="text-amber-500 font-bold" title="Belum Terverifikasi">⚠️</span>
                              )}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <span className="font-semibold text-gray-700 text-sm">{getCategoryLabel(lead.category)}</span>
                        <span className="block text-xs text-gray-400">{lead.city}</span>
                      </td>
                      <td className="py-4 px-5 text-center">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${getStatusBadgeClass(lead.status)}`}>
                          {getStatusLabel(lead.status)}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => {
                            setSelectedLead(lead);
                            setDrawerOpen(true);
                          }}
                          className="bg-primary hover:bg-primaryHover text-white px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm"
                        >
                          Outreach 💬
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* AI Canvassing outreach Slide-Over Drawer */}
      {drawerOpen && selectedLead && (
        <div className="fixed inset-0 z-40 overflow-hidden">
          {/* Backdrop overlay */}
          <div 
            className="absolute inset-0 bg-black/45 backdrop-blur-sm transition-opacity"
            onClick={() => setDrawerOpen(false)}
          ></div>

          <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-lg bg-white shadow-2xl flex flex-col justify-between h-full border-l border-gray-100 rounded-l-[40px] overflow-hidden animate-slide-over">
              
              {/* Drawer Header */}
              <div className="p-6 bg-primary text-white relative">
                <div className="absolute inset-0 opacity-5 bg-[url('https://www.transparenttextures.com/patterns/batik-subtle.png')] pointer-events-none"></div>
                <div className="relative z-10 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-gold uppercase tracking-wider">Outreach Prospek</span>
                    <h3 className="text-xl font-serif font-bold mt-1 text-white">{selectedLead.name}</h3>
                  </div>
                  <button 
                    onClick={() => setDrawerOpen(false)}
                    className="text-white/60 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-all text-sm"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Drawer Body (Scrollable) */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                
                {/* Section 1: Profil Prospek */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Profil & Verifikasi Kontak</h4>
                    <button 
                      onClick={() => {
                        if (isEditingContact) {
                          handleSaveContactEdit();
                        } else {
                          setIsEditingContact(true);
                        }
                      }}
                      className="text-[10px] font-bold text-gold hover:text-goldHover bg-gold/10 hover:bg-gold/20 px-2.5 py-1 rounded-xl transition-all"
                    >
                      {isEditingContact ? '💾 Simpan' : '✏️ Edit Kontak'}
                    </button>
                  </div>
                  
                  <div className="bg-gray-50 rounded-3xl p-4 space-y-3.5 text-xs border border-gray-200/40">
                    <div className="flex justify-between items-center"><span className="text-gray-400">Kategori:</span> <span className="font-bold text-gray-700">{getCategoryLabel(selectedLead.category)}</span></div>
                    <div className="flex justify-between items-center"><span className="text-gray-400">Kota Target:</span> <span className="font-bold text-gray-700">{selectedLead.city}</span></div>
                    
                    {/* Phone / WA Field */}
                    <div className="pt-2 border-t border-gray-100">
                      {isEditingContact ? (
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400">WhatsApp / Telepon</label>
                          <input 
                            type="text"
                            value={editPhone}
                            onChange={(e) => setEditPhone(e.target.value)}
                            className="w-full bg-white border border-gray-200 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-gold text-xs"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div>
                            <span className="text-gray-400 block mb-0.5">WhatsApp / Telepon:</span>
                            <span className="font-bold text-primary text-sm flex items-center gap-1.5">
                              📞 {selectedLead.phone}
                              {selectedLead.phoneVerified ? (
                                <span className="text-xs bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full font-bold border border-emerald-200 flex items-center gap-0.5">
                                  ✓ Terverifikasi
                                </span>
                              ) : (
                                <span className="text-xs bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded-full font-bold border border-amber-200/60 flex items-center gap-0.5">
                                  ⚠️ Belum Diverifikasi
                                </span>
                              )}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            {/* Google Search Helper */}
                            <a 
                              href={`https://www.google.com/search?q=${encodeURIComponent(selectedLead.name + ' ' + selectedLead.city + ' nomor telepon whatsapp kontak')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] bg-sky-50 text-sky-600 hover:bg-sky-100 px-2 py-1 rounded-lg border border-sky-200/50 font-bold transition-all flex items-center gap-0.5"
                              title="Cari nomor kontak resmi instansi ini di Google untuk verifikasi"
                            >
                              🔍 Cari di Google
                            </a>
                            
                            {/* Toggle Verification Button */}
                            <button
                              onClick={togglePhoneVerification}
                              className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition-all ${
                                selectedLead.phoneVerified 
                                  ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                                  : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {selectedLead.phoneVerified ? 'Batalkan Verifikasi' : 'Setel Terverifikasi'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Instagram Field */}
                    <div className="pt-2 border-t border-gray-100">
                      {isEditingContact ? (
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400">Instagram Handle (tanpa @)</label>
                          <input 
                            type="text"
                            value={editInstagram}
                            onChange={(e) => setEditInstagram(e.target.value)}
                            placeholder="username"
                            className="w-full bg-white border border-gray-200 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-gold text-xs"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div>
                            <span className="text-gray-400 block mb-0.5">Instagram:</span>
                            <span className="font-semibold text-gray-700 text-sm flex items-center gap-1.5">
                              📸 {selectedLead.instagram ? `@${selectedLead.instagram}` : '-'}
                              {selectedLead.instagram && (
                                selectedLead.instagramVerified ? (
                                  <span className="text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full font-bold border border-purple-200 flex items-center gap-0.5">
                                    ✓ Terverifikasi
                                  </span>
                                ) : (
                                  <span className="text-xs bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded-full font-bold border border-amber-200/60 flex items-center gap-0.5">
                                    ⚠️ Belum Diverifikasi
                                  </span>
                                )
                              )}
                            </span>
                          </div>
                          
                          {selectedLead.instagram && (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={toggleInstagramVerification}
                                className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition-all ${
                                  selectedLead.instagramVerified 
                                    ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                                    : 'bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100'
                                }`}
                              >
                                {selectedLead.instagramVerified ? 'Batalkan Verifikasi' : 'Setel Terverifikasi'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {isEditingContact && (
                      <div className="flex gap-2 justify-end pt-2 border-t border-gray-100">
                        <button 
                          onClick={() => {
                            setIsEditingContact(false);
                            setEditPhone(selectedLead.phone || '');
                            setEditInstagram(selectedLead.instagram || '');
                          }}
                          className="bg-gray-100 text-gray-600 hover:bg-gray-200 px-3 py-1 rounded-xl font-bold text-[10px] transition-all"
                        >
                          Batal
                        </button>
                        <button 
                          onClick={handleSaveContactEdit}
                          className="bg-gold text-white hover:bg-goldHover px-3 py-1 rounded-xl font-bold text-[10px] transition-all"
                        >
                          Simpan
                        </button>
                      </div>
                    )}

                    {selectedLead.email && <div className="flex justify-between items-center pt-2 border-t border-gray-100"><span className="text-gray-400">Email:</span> <span className="font-medium text-gray-600">{selectedLead.email}</span></div>}
                    {selectedLead.address && <div className="pt-2 border-t border-gray-100"><span className="text-gray-400 block mb-1">Alamat:</span> <span className="text-gray-600 leading-normal">{selectedLead.address}</span></div>}
                  </div>
                </div>

                {/* Section 2: Update Status Sales */}
                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Pipeline Status</h4>
                  <div className="flex flex-wrap gap-2">
                    {(['new', 'contacted', 'interested', 'deal', 'rejected'] as Lead['status'][]).map(status => (
                      <button
                        key={status}
                        onClick={() => handleUpdateStatus(selectedLead.id, status)}
                        className={`px-3 py-1.5 rounded-2xl text-[10px] font-bold border transition-all ${
                          selectedLead.status === status
                            ? getStatusBadgeClass(status) + ' ring-2 ring-gold/20'
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {getStatusLabel(status)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Section 3: Campaign & AI Copywriter */}
                <div className="pt-4 border-t border-gray-100">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Kempen Penawaran AI</h4>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-semibold text-gray-500 block mb-1">Jenis Pesan Penawaran</label>
                      <select
                        value={campaignType}
                        onChange={(e) => setCampaignType(e.target.value)}
                        className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs font-medium text-gray-700 focus:outline-none focus:ring-1 focus:ring-gold"
                      >
                        <option value="kemitraan_wo">Kerjasama Kemitraan WO/EO (Komisi & Tester)</option>
                        <option value="catering_kantor">Penawaran Catering Rapat Dinas/Instansi</option>
                        <option value="gathering_corporate">Paket Gubukan Event Company Gathering</option>
                        <option value="default_outreach">Outreach Umum / Event Sekolah</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-gray-500 block mb-1">Brief Tambahan untuk AI (Instruksi Kustom)</label>
                      <textarea
                        rows={2}
                        value={customBrief}
                        onChange={(e) => setCustomBrief(e.target.value)}
                        placeholder="Contoh: Beri diskon khusus 15%, sebutkan nama Owner Ibu Sinta, atau tekankan tanpa pengawet..."
                        className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-gold resize-none"
                      />
                    </div>

                    {generating ? (
                      <div className="bg-gray-50 rounded-3xl p-8 border border-dashed border-gray-200 text-center flex flex-col items-center justify-center gap-3">
                        <div className="w-8 h-8 rounded-full border-4 border-gold/20 border-t-gold animate-spin"></div>
                        <span className="text-xs font-bold text-primary">AI sedang merancang copywriting khusus...</span>
                      </div>
                    ) : generatedMessage ? (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-semibold text-gray-500">Draf Pesan AI (WhatsApp Format)</label>
                          <button
                            onClick={copyToClipboard}
                            className="text-primary hover:text-primaryHover text-[10px] font-bold"
                          >
                            📋 Salin Draf
                          </button>
                        </div>
                        <textarea
                          rows={12}
                          value={generatedMessage}
                          onChange={(e) => setGeneratedMessage(e.target.value)}
                          className="w-full bg-emerald-50/20 border border-emerald-100 rounded-3xl p-4 text-xs leading-relaxed text-gray-700 focus:outline-none font-mono focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>
                    ) : (
                      <button
                        onClick={handleGenerateMessage}
                        className="w-full bg-primary hover:bg-primaryHover text-white font-bold py-3.5 rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 text-xs"
                      >
                        🧠 Buat Draf Pesan AI
                      </button>
                    )}
                  </div>
                </div>

                {/* Section 4: Riwayat Kontak */}
                <div className="pt-4 border-t border-gray-100">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Riwayat Hubungan (Canvassing History)</h4>
                  {canvassingLogs.length > 0 ? (
                    <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                      {canvassingLogs.map((log) => (
                        <div key={log.id} className="bg-gray-50 border border-gray-150 rounded-2xl p-3 text-[11px] space-y-1.5 shadow-sm">
                          <div className="flex justify-between items-center text-[9px] text-gray-400 font-medium">
                            <span className="font-bold flex items-center gap-1">
                              {log.channel === 'whatsapp' ? '💬 WhatsApp' : '📸 Instagram'}
                            </span>
                            <span>{new Date(log.sentAt).toLocaleString('id-ID')}</span>
                          </div>
                          <p className="text-gray-600 italic line-clamp-2 leading-relaxed" title={log.messageSent}>
                            "{log.messageSent}"
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-gray-400 italic font-light">Belum ada riwayat pengiriman pesan untuk prospek ini.</p>
                  )}
                </div>

              </div>

              {/* Drawer Footer Actions */}
              <div className="p-6 bg-gray-50 border-t border-gray-100 flex items-center gap-3">
                <button
                  onClick={() => handleDeleteLead(selectedLead.id)}
                  className="bg-red-50 hover:bg-red-100 text-red-600 px-4 py-3.5 rounded-2xl font-bold text-xs transition-all border border-red-100"
                >
                  Hapus Prospek
                </button>
                <button
                  onClick={sendWhatsApp}
                  disabled={!generatedMessage}
                  className={`flex-1 font-bold py-3.5 rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 text-xs ${
                    generatedMessage 
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer' 
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  <span>💬</span> Kirim via WhatsApp Web
                </button>
                {selectedLead.instagram && (
                  <button
                    onClick={sendInstagramDM}
                    disabled={!generatedMessage}
                    className={`font-bold py-3.5 px-4 rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 text-xs ${
                      generatedMessage 
                        ? 'bg-purple-600 hover:bg-purple-700 text-white cursor-pointer' 
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <span>📸</span> Salin & IG DM
                  </button>
                )}
              </div>

             </div>
           </div>
         </div>
       )}

      {/* Add Lead Manual Modal Dialog */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
          {/* Backdrop overlay */}
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsAddModalOpen(false)}
          ></div>

          {/* Modal Container */}
          <div className="bg-white rounded-[32px] max-w-lg w-full p-6 shadow-2xl relative border border-gray-100 animate-in fade-in zoom-in-95 duration-200 z-10 flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-4">
              <div>
                <span className="text-[10px] font-bold text-gold uppercase tracking-wider">Registrasi Prospek B2B</span>
                <h3 className="text-lg font-serif font-black text-primary mt-0.5">Tambah Prospek Baru</h3>
              </div>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 bg-gray-50 hover:bg-gray-100 p-2 rounded-full transition-all text-xs"
              >
                ✕
              </button>
            </div>

            {/* Scrollable Form */}
            <form onSubmit={handleAddLeadSubmit} className="flex-1 overflow-y-auto pr-1 space-y-4 text-xs">
              {/* Google Maps Link / AI Auto-fill Section */}
              <div className="bg-emerald-50/50 border border-emerald-100/80 rounded-2xl p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-emerald-800 flex items-center gap-1.5">
                    <span>🗺️ Link Google Maps</span>
                    <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-normal">AI Auto-Fill</span>
                  </label>
                </div>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={newLeadMapsUrl}
                    onChange={(e) => setNewLeadMapsUrl(e.target.value)}
                    placeholder="Tempel link Google Maps atau short link maps.app.goo.gl..."
                    className="flex-1 bg-white border border-emerald-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAutoFill}
                    disabled={isAutoFilling}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    {isAutoFilling ? (
                      <>
                        <span className="animate-spin h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full"></span>
                        <span>Memuat...</span>
                      </>
                    ) : (
                      <>
                        <span>⚡</span>
                        <span>Isi Otomatis</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[10px] text-emerald-700/80 mt-0.5">
                  Tempel link Google Maps, lalu klik <strong>Isi Otomatis</strong> untuk mengekstrak info kontak via AI.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Nama Prospek */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-gray-600">Nama Prospek/Instansi <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={newLeadName}
                    onChange={(e) => setNewLeadName(e.target.value)}
                    placeholder="Contoh: Majesty WO / Dinas Kesehatan"
                    className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-gold text-xs"
                  />
                </div>

                {/* No Telepon */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-gray-600">No. WhatsApp/Telepon <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={newLeadPhone}
                    onChange={(e) => setNewLeadPhone(e.target.value)}
                    placeholder="Contoh: 0852xxxxxxxx"
                    className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-gold text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Kategori */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-gray-600">Kategori</label>
                  <select
                    value={newLeadCategory}
                    onChange={(e) => setNewLeadCategory(e.target.value as any)}
                    className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-gold text-xs"
                  >
                    <option value="wedding_organizer">Wedding Organizer (WO)</option>
                    <option value="dinas_government">Dinas / Instansi Kedinasan</option>
                    <option value="corporate">Perusahaan (Corporate B2B)</option>
                    <option value="school">Sekolah & Universitas</option>
                  </select>
                </div>

                {/* Kota */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-gray-600">Kota Wilayah</label>
                  <select
                    value={newLeadCity}
                    onChange={(e) => setNewLeadCity(e.target.value as any)}
                    className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-gold text-xs"
                  >
                    <option value="Surabaya">Surabaya</option>
                    <option value="Sidoarjo">Sidoarjo</option>
                    <option value="Gresik">Gresik</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Instagram */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-gray-600">Instagram Handle (tanpa @)</label>
                  <input
                    type="text"
                    value={newLeadInstagram}
                    onChange={(e) => setNewLeadInstagram(e.target.value)}
                    placeholder="Contoh: majesty.organizer"
                    className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-gold text-xs"
                  />
                </div>

                {/* Email */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-semibold text-gray-600">Email Resmi</label>
                  <input
                    type="email"
                    value={newLeadEmail}
                    onChange={(e) => setNewLeadEmail(e.target.value)}
                    placeholder="Contoh: info@majesty.com"
                    className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-gold text-xs"
                  />
                </div>
              </div>

              {/* Alamat Lengkap */}
              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-gray-600">Alamat Lengkap</label>
                <input
                  type="text"
                  value={newLeadAddress}
                  onChange={(e) => setNewLeadAddress(e.target.value)}
                  placeholder="Contoh: Jl. Manyar Kertoarjo No. 45, Surabaya"
                  className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-gold text-xs"
                />
              </div>

              {/* Catatan / Keterangan */}
              <div className="flex flex-col gap-1.5">
                <label className="font-semibold text-gray-600">Catatan Khusus Prospek</label>
                <textarea
                  rows={3}
                  value={newLeadNotes}
                  onChange={(e) => setNewLeadNotes(e.target.value)}
                  placeholder="Masukkan detail tambahan, misalnya: PIC Bpk. Budi, sering memesan dawet pondokan untuk resepsi gedung..."
                  className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-1 focus:ring-gold text-xs resize-none"
                />
              </div>

              {/* Footer Actions */}
              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-5 py-3 rounded-2xl font-bold text-xs transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-gold hover:bg-goldHover text-primary px-6 py-3 rounded-2xl font-bold text-xs transition-all shadow-md"
                >
                  💾 Simpan Prospek
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
     </AdminLayout>
   );
 }
