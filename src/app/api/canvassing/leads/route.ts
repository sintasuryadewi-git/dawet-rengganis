import { NextResponse } from 'next/server';
import { db, Lead } from '@/lib/db';

export async function GET() {
  try {
    const leads = await db.getLeads();
    return NextResponse.json({ success: true, data: leads });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch leads' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, category, address, city, phone, instagram, email, notes } = body;

    if (!name || !category || !city || !phone) {
      return NextResponse.json(
        { success: false, error: 'Name, category, city, and phone are required fields' },
        { status: 400 }
      );
    }

    const newLead = await db.addLead({
      name,
      category,
      address,
      city,
      phone,
      instagram,
      email,
      notes
    });

    return NextResponse.json({ success: true, data: newLead });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create lead' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, name, category, address, city, phone, instagram, email, status, notes, phoneVerified, instagramVerified, createdAt } = body;
 
     if (!id) {
       return NextResponse.json(
         { success: false, error: 'Lead ID is required' },
         { status: 400 }
       );
     }

     // Fetch existing lead to preserve original createdAt
     const existingLeads = await db.getLeads();
     const existingLead = existingLeads.find(l => l.id === id);
     const originalCreatedAt = existingLead ? existingLead.createdAt : new Date().toISOString();
 
     const updatedLead = await db.updateLead({
       id,
       name,
       category,
       address,
       city,
       phone,
       instagram,
       email,
       status,
       notes,
       phoneVerified,
       instagramVerified,
       createdAt: createdAt || originalCreatedAt,
       updatedAt: new Date().toISOString()
     });

    return NextResponse.json({ success: true, data: updatedLead });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update lead' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Lead ID is required' },
        { status: 400 }
      );
    }

    await db.deleteLead(id);
    return NextResponse.json({ success: true, message: 'Lead deleted successfully' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete lead' },
      { status: 500 }
    );
  }
}
