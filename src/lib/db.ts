import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  slug: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  productPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType: 'pickup' | 'delivery';
  pickupDatetime?: string;
  deliveryAddress?: string;
  deliveryZone?: string;
  shippingCost: number;
  subtotal: number;
  totalAmount: number;
  paymentStatus: 'pending' | 'paid' | 'expired' | 'cancelled';
  orderStatus: 'diterima' | 'diproses' | 'siap' | 'dikirim' | 'selesai';
  xenditInvoiceId?: string;
  xenditPaymentUrl?: string;
  notes?: string;
  createdAt: string;
  items: OrderItem[];
}

export interface Member {
  id: string;
  name: string;
  phone: string;
  email: string;
  createdAt: string;
}

export interface ShippingZone {
  id: string;
  name: string;
  description: string;
  cost: number;
}

export interface BrandingSettings {
  logoText: string;
  logoLetter: string;
  logoImageUrl?: string;
  address: string;
  hours: string;
}

export interface PromoBanner {
  id: number;
  title: string;
  subtitle: string;
  imageUrl: string;
  tag: string;
}

const DEFAULT_BRANDING: BrandingSettings = {
  logoText: 'Dawet Rengganis',
  logoLetter: 'R',
  logoImageUrl: '',
  address: 'Jl Bratang Gede No.30, Surabaya',
  hours: '08.00 - 21.00'
};

const DEFAULT_BANNERS: PromoBanner[] = [
  {
    id: 1,
    title: 'Spesial Promo Nusantara',
    subtitle: 'Nikmati diskon bundling 15% untuk pembelian Dawet Rengganis Large isi 3 cup varian apa saja!',
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=1000&q=80',
    tag: 'Diskon Bundling'
  },
  {
    id: 2,
    title: 'Wedding & Akad Keraton',
    subtitle: 'Sempurnakan momen sakral pernikahan, akad, atau siraman Anda dengan booth dawet estetik keraton kami.',
    imageUrl: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=1000&q=80',
    tag: 'Paket Wedding'
  },
  {
    id: 3,
    title: 'Corporate Gathering & Events',
    subtitle: 'Hadirkan kesegaran premium Dawet Rengganis langsung ke kantor Anda. Praktis, steril, dan berkelas.',
    imageUrl: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=1000&q=80',
    tag: 'Corporate Booking'
  }
];

// Default preloaded products
const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'p1',
    name: 'Dawet Rengganis Original (Reguler)',
    description: 'Kesegaran dawet asli Nusantara dengan resep tradisional keraton, disajikan dengan kuah santan gurih segar dan saus gula aren murni premium.',
    price: 15000,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80',
    isAvailable: true,
    slug: 'dawet-rengganis-original-reguler'
  },
  {
    id: 'p2',
    name: 'Dawet Rengganis Original (Large)',
    description: 'Kesegaran dawet asli Nusantara ukuran besar yang memuaskan dahaga, dengan kuah santan gurih segar dan gula aren murni premium keraton.',
    price: 20000,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80',
    isAvailable: true,
    slug: 'dawet-rengganis-original-large'
  },
  {
    id: 'p3',
    name: 'Dawet Rengganis Salted Caramel (Reguler)',
    description: 'Sentuhan modern bersanding dengan warisan Nusantara. Kombinasi manis gurih gurih dari saus salted caramel khas Rengganis.',
    price: 15000,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80',
    isAvailable: true,
    slug: 'dawet-rengganis-salted-caramel-reguler'
  },
  {
    id: 'p4',
    name: 'Dawet Rengganis Salted Caramel (Large)',
    description: 'Kombinasi modern-tradisional dalam porsi besar yang mewah. Perpaduan gurih salted caramel dan dawet tradisional kenyal khas Rengganis.',
    price: 20000,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80',
    isAvailable: true,
    slug: 'dawet-rengganis-salted-caramel-large'
  },
  {
    id: 'p5',
    name: 'Dawet Rengganis Pandan (Reguler)',
    description: 'Aroma wangi daun pandan suji asli yang harum meresap ke dalam bulir dawet, disajikan dengan kuah santan segar dan gula aren manis legit.',
    price: 15000,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80',
    isAvailable: true,
    slug: 'dawet-rengganis-pandan-reguler'
  },
  {
    id: 'p6',
    name: 'Dawet Rengganis Pandan (Large)',
    description: 'Aroma harum pandan suji murni dalam ukuran besar. Memberikan ketenangan rasa Nusantara yang premium, segar, dan menenangkan.',
    price: 20000,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80',
    isAvailable: true,
    slug: 'dawet-rengganis-pandan-large'
  },
  {
    id: 'p7',
    name: 'Dawet Rengganis Creme Brulee (Reguler)',
    description: 'Menu pencuci mulut ala Prancis berpadu dengan kelezatan dawet Nusantara. Dilengkapi dengan topping caramel bakar yang renyah and harum.',
    price: 15000,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80',
    isAvailable: true,
    slug: 'dawet-rengganis-creme-brulee-reguler'
  },
  {
    id: 'p8',
    name: 'Dawet Rengganis Creme Brulee (Large)',
    description: 'Ukuran besar sensasi creme brulee mewah. Kenikmatan karamel bakar renyah di atas kuah santan gurih khas Rengganis dalam porsi jumbo.',
    price: 20000,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80',
    isAvailable: true,
    slug: 'dawet-rengganis-creme-brulee-large'
  },
  {
    id: 'p9',
    name: 'Dawet Rengganis Taro (Reguler)',
    description: 'Bulir dawet tradisional premium berpadu dengan kelembutan rasa taro (talas) yang creamy, legit, dan harum aromatik.',
    price: 15000,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80',
    isAvailable: true,
    slug: 'dawet-rengganis-taro-reguler'
  },
  {
    id: 'p10',
    name: 'Dawet Rengganis Taro (Large)',
    description: 'Kenikmatan taro creamy lembut porsi jumbo. Menawarkan kepuasan rasa dawet modern dengan sentuhan tradisi Nusantara yang kental.',
    price: 20000,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=500&q=80',
    isAvailable: true,
    slug: 'dawet-rengganis-taro-large'
  }
];

const DEFAULT_ZONES: ShippingZone[] = [
  { id: 'zona1', name: 'Surabaya Pusat / Timur / Selatan', description: 'Radius <15km dari outlet', cost: 10000 },
  { id: 'zona2', name: 'Surabaya Barat / Utara / Sidoarjo', description: 'Radius 15km - 25km', cost: 15000 },
  { id: 'zona3', name: 'Gresik / Bangkalan / Radius Jauh', description: 'Radius >25km', cost: 20000 }
];

const DEFAULT_MEMBERS: Member[] = [
  { id: 'm1', name: 'Budi Mitax', phone: '081234567890', email: 'bmitax@example.com', createdAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString() },
  { id: 'm2', name: 'Roro Ayu', phone: '089876543210', email: 'roro@example.com', createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString() }
];

// Checking if real Supabase details are provided
const hasSupabase = () => {
  return process.env.NEXT_PUBLIC_SUPABASE_URL !== undefined && 
         process.env.NEXT_PUBLIC_SUPABASE_URL !== '' && 
         process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== undefined && 
         process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== '';
};

// Helper for LocalStorage fallback
const getStorage = <T>(key: string, defaultValue: T): T => {
  if (typeof window === 'undefined') return defaultValue;
  const stored = localStorage.getItem(key);
  if (!stored) {
    localStorage.setItem(key, JSON.stringify(defaultValue));
    return defaultValue;
  }
  try {
    return JSON.parse(stored) as T;
  } catch (e) {
    return defaultValue;
  }
};

const setStorage = <T>(key: string, value: T): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
};

export const db = {
  // Products
  async getProducts(): Promise<Product[]> {
    if (hasSupabase()) {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: true });
      if (!error && data) {
        return data.map(p => ({
          id: p.id,
          name: p.name,
          description: p.description,
          price: p.price,
          imageUrl: p.image_url,
          isAvailable: p.is_available,
          slug: p.slug
        }));
      }
    }
    return getStorage<Product[]>('rengganis_products_v2', DEFAULT_PRODUCTS);
  },
  
  async saveProducts(products: Product[]): Promise<void> {
    setStorage('rengganis_products_v2', products);
  },
  
  async getProductBySlug(slug: string): Promise<Product | undefined> {
    const products = await this.getProducts();
    return products.find(p => p.slug === slug);
  },

  async updateProduct(updated: Product): Promise<void> {
    if (hasSupabase()) {
      await supabase
        .from('products')
        .upsert({
          id: updated.id.startsWith('p-') ? undefined : updated.id,
          name: updated.name,
          description: updated.description,
          price: updated.price,
          image_url: updated.imageUrl,
          is_available: updated.isAvailable,
          slug: updated.slug
        });
    }
    const products = await this.getProducts();
    const index = products.findIndex(p => p.id === updated.id);
    if (index !== -1) {
      products[index] = updated;
    } else {
      products.push(updated);
    }
    await this.saveProducts(products);
  },

  async deleteProduct(id: string): Promise<void> {
    if (hasSupabase()) {
      await supabase.from('products').delete().eq('id', id);
    }
    const products = (await this.getProducts()).filter(p => p.id !== id);
    await this.saveProducts(products);
  },

  // Shipping Zones / Settings
  async getZones(): Promise<ShippingZone[]> {
    if (hasSupabase()) {
      const { data, error } = await supabase.from('shipping_zones').select('*');
      if (!error && data) return data;
    }
    return getStorage<ShippingZone[]>('rengganis_zones', DEFAULT_ZONES);
  },

  async saveZones(zones: ShippingZone[]): Promise<void> {
    if (hasSupabase()) {
      await supabase.from('shipping_zones').upsert(zones);
    }
    setStorage('rengganis_zones', zones);
  },

  // Members
  async getMembers(): Promise<Member[]> {
    if (hasSupabase()) {
      const { data, error } = await supabase.from('members').select('*').order('created_at', { ascending: false });
      if (!error && data) return data;
    }
    return getStorage<Member[]>('rengganis_members', DEFAULT_MEMBERS);
  },

  async addMember(member: Omit<Member, 'id' | 'createdAt'>): Promise<Member> {
    const newId = 'm-' + Math.random().toString(36).substr(2, 9);
    const newCreatedAt = new Date().toISOString();
    
    if (hasSupabase()) {
      const { data, error } = await supabase
        .from('members')
        .insert({
          name: member.name,
          phone: member.phone,
          email: member.email
        })
        .select()
        .single();
      if (!error && data) return data;
    }

    const members = await this.getMembers();
    const newMember: Member = {
      ...member,
      id: newId,
      createdAt: newCreatedAt
    };
    members.push(newMember);
    setStorage('rengganis_members', members);
    return newMember;
  },

  // Orders
  async getOrders(): Promise<Order[]> {
    if (hasSupabase()) {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        // Fetch order items for each order
        const ordersWithItems = await Promise.all(data.map(async (ord) => {
          const { data: itemsData } = await supabase.from('order_items').select('*').eq('order_id', ord.id);
          return {
            id: ord.id,
            orderNumber: ord.order_number,
            customerName: ord.customer_name,
            customerPhone: ord.customer_phone,
            fulfillmentType: ord.fulfillment_type,
            pickupDatetime: ord.pickup_datetime,
            deliveryAddress: ord.delivery_address,
            deliveryZone: ord.delivery_zone,
            shippingCost: ord.shipping_cost,
            subtotal: ord.subtotal,
            totalAmount: ord.total_amount,
            paymentStatus: ord.payment_status,
            orderStatus: ord.order_status,
            xenditInvoiceId: ord.xendit_invoice_id,
            xenditPaymentUrl: ord.xendit_payment_url,
            notes: ord.notes,
            createdAt: ord.created_at,
            items: itemsData ? itemsData.map(i => ({
              id: i.id,
              productId: i.product_id,
              productName: i.product_name,
              productPrice: i.product_price,
              quantity: i.quantity,
              subtotal: i.subtotal
            })) : []
          } as Order;
        }));
        return ordersWithItems;
      }
    }
    return getStorage<Order[]>('rengganis_orders', []);
  },

  async saveOrders(orders: Order[]): Promise<void> {
    setStorage('rengganis_orders', orders);
  },

  async addOrder(order: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'orderStatus' | 'paymentStatus'> & { id?: string; paymentStatus?: Order['paymentStatus'] }): Promise<Order> {
    const newId = order.id || 'ord-' + Math.random().toString(36).substr(2, 9);
    const orderNumber = 'RG-' + Math.floor(100000 + Math.random() * 900000);
    const paymentStatus = order.paymentStatus || 'pending';
    const createdAt = new Date().toISOString();

    if (hasSupabase()) {
      const { data: ordData, error: ordError } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          customer_name: order.customerName,
          customer_phone: order.customerPhone,
          fulfillment_type: order.fulfillmentType,
          delivery_address: order.deliveryAddress,
          delivery_zone: order.deliveryZone,
          shipping_cost: order.shippingCost,
          subtotal: order.subtotal,
          total_amount: order.totalAmount,
          payment_status: paymentStatus,
          order_status: 'diterima',
          notes: order.notes,
          xendit_invoice_id: order.xenditInvoiceId,
          xendit_payment_url: order.xenditPaymentUrl
        })
        .select()
        .single();
      
      if (!ordError && ordData) {
        // Insert items
        const itemsToInsert = order.items.map(i => ({
          order_id: ordData.id,
          product_name: i.productName,
          product_price: i.productPrice,
          quantity: i.quantity,
          subtotal: i.subtotal
        }));
        await supabase.from('order_items').insert(itemsToInsert);
        
        return {
          ...order,
          id: ordData.id,
          orderNumber: ordData.order_number,
          orderStatus: 'diterima',
          paymentStatus: ordData.payment_status,
          createdAt: ordData.created_at
        } as Order;
      }
    }

    const orders = await this.getOrders();
    const newOrder: Order = {
      ...order,
      id: newId,
      orderNumber,
      orderStatus: 'diterima',
      paymentStatus,
      createdAt
    };
    orders.push(newOrder);
    await this.saveOrders(orders);
    return newOrder;
  },

  async updateOrder(updated: Order): Promise<void> {
    if (hasSupabase()) {
      await supabase
        .from('orders')
        .update({
          order_status: updated.orderStatus,
          payment_status: updated.paymentStatus
        })
        .eq('id', updated.id);
    }
    const orders = await this.getOrders();
    const index = orders.findIndex(o => o.id === updated.id);
    if (index !== -1) {
      orders[index] = updated;
      await this.saveOrders(orders);
    }
  },

  async getOrderById(id: string): Promise<Order | undefined> {
    if (hasSupabase()) {
      const { data: ord } = await supabase.from('orders').select('*').eq('id', id).single();
      if (ord) {
        const { data: itemsData } = await supabase.from('order_items').select('*').eq('order_id', ord.id);
        return {
          id: ord.id,
          orderNumber: ord.order_number,
          customerName: ord.customer_name,
          customerPhone: ord.customer_phone,
          fulfillmentType: ord.fulfillment_type,
          pickupDatetime: ord.pickup_datetime,
          deliveryAddress: ord.delivery_address,
          deliveryZone: ord.delivery_zone,
          shippingCost: ord.shipping_cost,
          subtotal: ord.subtotal,
          totalAmount: ord.total_amount,
          paymentStatus: ord.payment_status,
          orderStatus: ord.order_status,
          xenditInvoiceId: ord.xendit_invoice_id,
          xenditPaymentUrl: ord.xendit_payment_url,
          notes: ord.notes,
          createdAt: ord.created_at,
          items: itemsData ? itemsData.map(i => ({
            id: i.id,
            productId: i.product_id,
            productName: i.product_name,
            productPrice: i.product_price,
            quantity: i.quantity,
            subtotal: i.subtotal
          })) : []
        } as Order;
      }
    }
    const orders = await this.getOrders();
    return orders.find(o => o.id === id);
  },

  // Media & Branding Helpers
  getBranding(): BrandingSettings {
    return getStorage<BrandingSettings>('rengganis_branding', DEFAULT_BRANDING);
  },
  
  saveBranding(settings: BrandingSettings): void {
    setStorage('rengganis_branding', settings);
  },
  
  getPromoBanners(): PromoBanner[] {
    return getStorage<PromoBanner[]>('rengganis_banners', DEFAULT_BANNERS);
  },
  
  savePromoBanners(banners: PromoBanner[]): void {
    setStorage('rengganis_banners', banners);
  },

  // Active Session Mock (Auth)
  getCurrentMember(): Member | null {
    return getStorage<Member | null>('rengganis_current_member', null);
  },

  setCurrentMember(member: Member | null): void {
    setStorage('rengganis_current_member', member);
  },

  getCurrentAdmin(): string | null {
    return getStorage<string | null>('rengganis_current_admin', null);
  },

  setCurrentAdmin(username: string | null): void {
    setStorage('rengganis_current_admin', username);
  }
};
