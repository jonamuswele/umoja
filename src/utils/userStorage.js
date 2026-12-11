const notifyServicesUpdated = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event('umoja_services_updated')); };
const notifyListingsUpdated = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event('umoja_listings_updated')); };
import { SERVICES } from '../data/servicesData';
import { apiService } from '../services/api';

const STORAGE_KEYS = {
  USER: 'umoja_user',
  INTERESTED: 'umoja_interested',
  NOTIFICATIONS: 'umoja_notifications',
  MESSAGES: 'umoja_messages',
  LISTINGS: 'umoja_user_listings',
  SERVICES: 'umoja_services',
  ADMIN_LOGS: 'umoja_admin_logs'
};

// Automatic cleanup for users migrating from legacy demo versions
const PROD_STORAGE_VERSION = 'umoja_prod_v1.0';
if (typeof window !== 'undefined') {
  try {
    const version = localStorage.getItem('umoja_version');
    if (version !== PROD_STORAGE_VERSION) {
      const oldUser = localStorage.getItem(STORAGE_KEYS.USER);
      if (oldUser && (oldUser.includes('Jonathan K') || oldUser.includes('Victoria Adeleke') || oldUser.includes('demo'))) {
        localStorage.removeItem(STORAGE_KEYS.USER);
      }
      localStorage.removeItem(STORAGE_KEYS.SERVICES);
      localStorage.removeItem(STORAGE_KEYS.LISTINGS);
      localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS);
      localStorage.removeItem(STORAGE_KEYS.MESSAGES);
      localStorage.removeItem(STORAGE_KEYS.ADMIN_LOGS);
      localStorage.setItem('umoja_version', PROD_STORAGE_VERSION);
    }
  } catch (e) {
    // Non-blocking in non-standard environments
  }
}

// Clean Production Initial Stores - Zero Dummy Data
export const DEFAULT_INTERESTED = [];
export const DEFAULT_NOTIFICATIONS = [];
export const DEFAULT_MESSAGES = [];
export const DEFAULT_LISTINGS = [];

// Helper functions for LocalStorage management
export const getUser = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.USER);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    return null;
  }
};

export const saveUser = (user) => {
  try {
    if (!user) {
      localStorage.removeItem(STORAGE_KEYS.USER);
    } else {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    }
  } catch (e) {
    console.error('Failed to save user', e);
  }
};

export const getInterested = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.INTERESTED);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

export const addInterested = (item) => {
  try {
    const current = getInterested();
    const exists = current.some(i => i.id === item.id || (item.title && i.title === item.title));
    if (exists) return current;

    const newItem = {
      id: item.id || `int-${Date.now()}`,
      serviceId: item.serviceId || 'explore',
      title: item.title || 'Untitled Property',
      location: item.location || 'Lagos, Nigeria',
      priceNgn: item.priceNgn || item.price || 0,
      priceUsd: item.priceUsd || Math.round((item.priceNgn || item.price || 0) / 1600),
      type: item.type || 'Property',
      size: item.size || item.plotSize || 'Standard',
      image: item.mainImage || item.image || (item.images && item.images[0]) || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800',
      images: item.images || [item.mainImage || item.image || 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800'],
      videoUrl: item.videoUrl || '',
      dateAdded: 'Just now',
      titleType: item.titleType || 'Verified Title',
      ownerName: item.ownerName || item.agentOrProvider || 'Verified Property Owner',
      ownerAvatar: item.ownerAvatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100',
      ownerRole: item.ownerRole || 'Property Owner Representative',
      ownerThreadId: item.ownerThreadId || `thread-${item.id || Date.now()}`
    };

    const updated = [newItem, ...current];
    localStorage.setItem(STORAGE_KEYS.INTERESTED, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return [];
  }
};

export const removeInterested = (itemId) => {
  try {
    const current = getInterested();
    const updated = current.filter(i => i.id !== itemId);
    localStorage.setItem(STORAGE_KEYS.INTERESTED, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return [];
  }
};

let hasSyncedNotifications = false;
export const getNotifications = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    const cached = data ? JSON.parse(data) : DEFAULT_NOTIFICATIONS;

    if (!hasSyncedNotifications) {
      hasSyncedNotifications = true;
      apiService.getNotificationsList(getUser()).then(remote => {
        if (Array.isArray(remote)) {
          localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(remote));
        }
      }).catch(() => {});
    }

    return cached;
  } catch (e) {
    return DEFAULT_NOTIFICATIONS;
  }
};

export const markAllNotificationsRead = () => {
  try {
    const current = getNotifications();
    const updated = current.map(n => ({ ...n, read: true }));
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(updated));
    apiService.markAllNotificationsRead(getUser()).catch(() => {});
    return updated;
  } catch (e) {
    return [];
  }
};

export const markNotificationRead = (notifId) => {
  try {
    const current = getNotifications();
    const updated = current.map(n => n.id === notifId ? { ...n, read: true } : n);
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(updated));
    apiService.markNotificationRead(notifId, getUser()).catch(() => {});
    return updated;
  } catch (e) {
    return [];
  }
};

export const addNotification = (notif) => {
  try {
    const current = getNotifications();
    const newNotif = {
      id: `notif-${Date.now()}`,
      title: notif.title,
      message: notif.message,
      time: 'Just now',
      read: false,
      category: notif.category || 'general'
    };
    const updated = [newNotif, ...current];
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return [];
  }
};

let hasSyncedMessages = false;
export const getMessages = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.MESSAGES);
    const cached = data ? JSON.parse(data) : DEFAULT_MESSAGES;

    if (!hasSyncedMessages) {
      hasSyncedMessages = true;
      apiService.getThreads(getUser()).then(remote => {
        if (Array.isArray(remote)) {
          localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(remote));
        }
      }).catch(() => {});
    }

    return cached;
  } catch (e) {
    return DEFAULT_MESSAGES;
  }
};

export const sendMessageToThread = (threadId, text) => {
  try {
    const threads = getMessages();
    const updated = threads.map(t => {
      if (t.id === threadId) {
        const newMsg = {
          id: `msg-${Date.now()}`,
          sender: 'me',
          text,
          time: 'Just now'
        };
        return {
          ...t,
          time: 'Just now',
          messages: [...(t.messages || []), newMsg]
        };
      }
      return t;
    });
    localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(updated));
    
    apiService.sendMessage(threadId, text, getUser()).then(res => {
      if (res?.threadMessages) {
        const currentThreads = getMessages();
        const synced = currentThreads.map(t => {
          if (t.id === threadId) {
            return { ...t, messages: res.threadMessages, time: 'Just now' };
          }
          return t;
        });
        localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(synced));
      }
    }).catch(() => {});

    return updated;
  } catch (e) {
    return [];
  }
};

export const markThreadRead = (threadId) => {
  try {
    const threads = getMessages();
    const updated = threads.map(t => {
      if (t.id === threadId) {
        return { ...t, unreadCount: 0 };
      }
      return t;
    });
    localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(updated));
    apiService.markThreadRead(threadId, getUser()).catch(() => {});
    return updated;
  } catch (e) {
    return [];
  }
};

export const ensureThreadForOwner = (ownerDetails, propertyTitle = '') => {
  try {
    const threads = getMessages();
    const existing = threads.find(t => 
      t.id === ownerDetails.ownerThreadId || 
      t.id === ownerDetails.threadId || 
      t.contactName === ownerDetails.ownerName
    );

    if (existing) {
      return existing.id;
    }

    const newThreadId = ownerDetails.ownerThreadId || `thread-owner-${Date.now()}`;
    const newThread = {
      id: newThreadId,
      contactName: ownerDetails.ownerName || 'Property Owner',
      contactAvatar: ownerDetails.ownerAvatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100',
      contactRole: ownerDetails.ownerRole || 'Verified Property Owner',
      propertyTitle: propertyTitle || ownerDetails.title || 'Verified Property',
      unreadCount: 0,
      time: 'Just now',
      messages: [
        {
          id: `msg-welcome-${Date.now()}`,
          sender: 'other',
          text: `Hello! I am the verified owner of "${propertyTitle || ownerDetails.title || 'this property'}". Thank you for showing interest! Feel free to ask about inspections, title documentation, or offers.`,
          time: 'Just now'
        }
      ]
    };

    const updated = [newThread, ...threads];
    localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(updated));
    apiService.ensureThread(ownerDetails, getUser()).catch(() => {});
    return newThreadId;
  } catch (e) {
    return `thread-${Date.now()}`;
  }
};

let hasSyncedListings = false;
export const syncUserListings = async () => {
  try {
    const remote = await apiService.getListings(getUser());
    if (Array.isArray(remote)) {
      localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(remote));
      notifyListingsUpdated();
      return remote;
    }
  } catch (e) {
    // Non-blocking fallback to cached listings
  }
  return null;
};

export const getUserListings = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.LISTINGS);
    const cached = data ? JSON.parse(data) : DEFAULT_LISTINGS;

    if (!hasSyncedListings) {
      hasSyncedListings = true;
      syncUserListings();
    }

    return cached;
  } catch (e) {
    return DEFAULT_LISTINGS;
  }
};

export const addUserListing = (listing, currentUser = null) => {
  try {
    const current = getUserListings();
    const isAdmin = currentUser?.role === 'admin';
    const newListing = {
      ...listing,
      id: listing.id || `listing-${Date.now()}`,
      postedBy: currentUser?.name || 'Verified Member',
      postedByRole: isAdmin ? 'Platform Administrator' : (currentUser?.roleTitle || currentUser?.role || 'Verified Member'),
      status: isAdmin ? 'Active' : 'Pending', // Pending approval for regular users!
      viewsCount: 1,
      inquiriesCount: 0,
      inquiryThreadIds: [],
      datePosted: 'Just now'
    };
    const updated = [newListing, ...current];
    localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(updated));

    if (!isAdmin) {
      addNotification({
        title: 'Listing Submitted for Verification',
        message: `"${listing.title || 'Your property'}" has been queued for super admin verification and title check before going live.`,
        category: 'inspection'
      });
      addAdminLog(`New listing submitted by ${newListing.postedBy}: "${newListing.title}" (Pending Approval)`, currentUser?.name);
    } else {
      addAdminLog(`Super Admin ${currentUser?.name || 'Admin'} published new live listing: "${newListing.title}"`, currentUser?.name);
    }

    apiService.addListing(newListing, currentUser).catch(err => {
      console.warn('Backend addListing failed', err);
    });

    return updated;
  } catch (e) {
    return [];
  }
};

export const updateUserListing = (listingId, updatedFields) => {
  try {
    const current = getUserListings();
    const updated = current.map(item => {
      if (item.id === listingId) {
        return {
          ...item,
          ...updatedFields,
          lastEdited: 'Just now'
        };
      }
      return item;
    });
    localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(updated));
    apiService.updateListing(listingId, updatedFields, getUser()).catch(err => {
      console.warn('Backend updateListing failed', err);
    });
    return updated;
  } catch (e) {
    return [];
  }
};

export const deleteUserListing = (listingId) => {
  try {
    const current = getUserListings();
    const target = current.find(l => l.id === listingId);
    const updated = current.filter(l => l.id !== listingId);
    localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(updated));
    if (target) {
      addAdminLog(`Deleted listing "${target.title}" (${target.id})`, getUser()?.name);
    }
    apiService.deleteListing(listingId, getUser()).catch(err => {
      console.warn('Backend deleteListing failed', err);
    });
    return updated;
  } catch (e) {
    return [];
  }
};

// ══════════════════════════════════════════════════════════════════════
// ADMIN LISTING MODERATION FUNCTIONS
// ══════════════════════════════════════════════════════════════════════

export const approveListing = (listingId, adminName = 'Super Admin') => {
  try {
    const current = getUserListings();
    let approvedListing = null;
    const updated = current.map(item => {
      if (item.id === listingId) {
        approvedListing = item;
        return {
          ...item,
          status: 'Active',
          approvedAt: 'Just now',
          approvedBy: adminName,
          suspensionReason: null
        };
      }
      return item;
    });
    localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(updated));
    notifyListingsUpdated();
    if (approvedListing) {
      addNotification({
        title: 'Listing Approved & Live!',
        message: `Your listing "${approvedListing.title}" was verified and approved by the Super Admin. It is now live on Umoja Terra.`,
        category: 'legal'
      });
      addAdminLog(`Approved listing "${approvedListing.title}" (${approvedListing.id})`, adminName);
    }
    apiService.approveListing(listingId, getUser() || { username: adminName, role: 'admin' }).catch(err => {
      console.warn('Backend approveListing failed', err);
    });
    return updated;
  } catch (e) {
    return [];
  }
};

export const suspendListing = (listingId, reason = 'Administrative review', adminName = 'Super Admin') => {
  try {
    const current = getUserListings();
    let suspendedItem = null;
    const updated = current.map(item => {
      if (item.id === listingId) {
        suspendedItem = item;
        return {
          ...item,
          status: 'Suspended',
          suspensionReason: reason,
          suspendedAt: 'Just now',
          suspendedBy: adminName
        };
      }
      return item;
    });
    localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(updated));
    notifyListingsUpdated();
    if (suspendedItem) {
      addNotification({
        title: 'Listing Suspended by Admin',
        message: `Your listing "${suspendedItem.title}" was suspended. Reason: ${reason}`,
        category: 'legal'
      });
      addAdminLog(`Suspended listing "${suspendedItem.title}" - Reason: ${reason}`, adminName);
    }
    apiService.suspendListing(listingId, reason, getUser() || { username: adminName, role: 'admin' }).catch(err => {
      console.warn('Backend suspendListing failed', err);
    });
    return updated;
  } catch (e) {
    return [];
  }
};

export const reactivateListing = (listingId, adminName = 'Super Admin') => {
  try {
    const current = getUserListings();
    let reactivatedItem = null;
    const updated = current.map(item => {
      if (item.id === listingId) {
        reactivatedItem = item;
        return {
          ...item,
          status: 'Active',
          suspensionReason: null,
          reactivatedAt: 'Just now'
        };
      }
      return item;
    });
    localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(updated));
    notifyListingsUpdated();
    if (reactivatedItem) {
      addNotification({
        title: 'Listing Re-activated',
        message: `Your listing "${reactivatedItem.title}" has been restored to Active status by the Super Admin.`,
        category: 'legal'
      });
      addAdminLog(`Re-activated listing "${reactivatedItem.title}"`, adminName);
    }
    apiService.reactivateListing(listingId, { username: adminName, role: 'admin' }).catch(err => {
      console.warn('Backend reactivateListing failed', err);
    });
    return updated;
  } catch (e) {
    return [];
  }
};

// ══════════════════════════════════════════════════════════════════════
// SERVICES & PRODUCTS STORE
// All products and services are OFF ('disabled') by default until Super Admin turns them ON!
// ══════════════════════════════════════════════════════════════════════

export const DEFAULT_SERVICE_ENRICHMENTS = {
  'buy-plots': {
    accentColor: '#1A3E26',
    layoutStyle: 'card-modern',
    heroHeadline: 'Verified Land & Plots',
    heroSubtitle: 'Clean government titles, verified beacons, and zero excision risk across prime corridors.',
    badgeText: 'Verified Titles',
    ctaLabel: 'Explore Land Plots',
    highlights: ['Zero excision disputes with registered survey coordinates', 'Institutional escrow security for diaspora and local buyers']
  },
  'buy-houses': {
    accentColor: '#1A3E26',
    layoutStyle: 'card-modern',
    heroHeadline: 'Buy Verified Luxury Houses',
    heroSubtitle: 'Contemporary residential duplexes, terraces, and apartments ready for immediate move-in.',
    badgeText: 'Premium Homes',
    ctaLabel: 'Explore Houses',
    highlights: ['Governor\'s Consent and registered deeds perfected', '24/7 power, treated water, and gated infrastructure']
  },
  'rent-properties': {
    accentColor: '#0F172A',
    layoutStyle: 'card-modern',
    heroHeadline: 'Verified Rentals & Serviced Apartments',
    heroSubtitle: 'Long-term luxury leases and executive serviced shortlets across premier locations.',
    badgeText: 'Verified Rentals',
    ctaLabel: 'Browse Rentals',
    highlights: ['Vetted landlords and standard SAN tenancy agreements', 'Serviced with treated water and dedicated backup power']
  },
  'property-management': {
    accentColor: '#1A3E26',
    layoutStyle: 'card-modern',
    heroHeadline: 'Institutional Real Estate & Asset Care',
    heroSubtitle: 'Complete hands-off peace of mind for diaspora investors, single-unit landlords, and residential gated communities.',
    badgeText: 'Verified Operations',
    ctaLabel: 'Select Management Plan',
    highlights: [
      'Automated tenant rent collections with zero confrontation',
      'Quarterly physical 4K photographic inspection reports',
      '24/7 emergency artisan dispatch with pre-negotiated labor rates',
      'Digital legal leases drafted by accredited SAN property attorneys'
    ]
  },
  'land-verification': {
    accentColor: '#D27D2D',
    layoutStyle: 'card-modern',
    heroHeadline: 'Accredited Land Verification Passes',
    heroSubtitle: 'Eliminate excision fraud, boundary disputes, and fake C of O risks before paying any land seller.',
    badgeText: 'NIS Licensed Surveyors',
    ctaLabel: 'Book Verification Pass',
    highlights: [
      'Dual-frequency GNSS RTK satellite boundary coordinate confirmation',
      'Surveyor General Alausa / AGIS cadastral charting check',
      'Official written legal opinion signed by certified property solicitor'
    ]
  },
  'legal-documentation': {
    accentColor: '#1A3E26',
    layoutStyle: 'card-modern',
    heroHeadline: 'Fixed-Price Property Conveyancing & Title Perfection',
    heroSubtitle: 'Direct access to senior property advocates and Nigerian Bar Association (NBA) conveyancing specialists.',
    badgeText: 'NBA Accredited Solicitors',
    ctaLabel: 'Retain Legal Counsel',
    highlights: [
      'Zero hidden lawyer percentages or inflated legal fees',
      'Legally binding escrow documentation protecting buyer funds',
      'Governor\'s Consent and Stamp Duty processing tracking'
    ]
  },
  'home-services': {
    accentColor: '#0F172A',
    layoutStyle: 'card-modern',
    heroHeadline: 'Verified Home Maintenance & Artisan Subscriptions',
    heroSubtitle: 'Never scramble for untrusted artisans. Pre-vetted plumbers, electricians, and HVAC engineers on monthly retainer.',
    badgeText: 'Pre-Vetted Artisans',
    ctaLabel: 'Choose Maintenance Plan',
    highlights: [
      'Guaranteed 2-hour response time for emergency plumbing and power leaks',
      'Zero contractor markup on genuine replacement parts',
      'All artisans background-checked with insured labor guarantee'
    ]
  },
  'interior-finishing': {
    accentColor: '#9A3412',
    layoutStyle: 'card-modern',
    heroHeadline: 'Architectural Interior Design & Staging Subscriptions',
    heroSubtitle: 'From single-room 3D concepts to full turnkey luxury staging for Airbnb and diaspora homes.',
    badgeText: 'Curated Finishes',
    ctaLabel: 'Book Design Package',
    highlights: [
      '1:1 Before & After spatial visualizers and photorealistic 3D renders',
      'Direct factory procurement discounts on imported Italian tiles and sanitaryware',
      'White-glove delivery, assembly, and turnkey staging'
    ]
  },
  'building-material': {
    accentColor: '#1A3E26',
    layoutStyle: 'card-modern',
    heroHeadline: 'Direct Factory-Gate Material Supply Memberships',
    heroSubtitle: 'Guaranteed genuine Dangote/BUA cement, certified TMT high-yield rebar, and granite shipped straight from depots.',
    badgeText: 'Factory Depot Direct',
    ctaLabel: 'Join Supply Network',
    highlights: [
      'Eliminate compromised fake rebar and sub-standard hollow block risks',
      'Flatbed 30-ton trailer direct dispatch with digital weighbridge receipts',
      'Escrow payment settlement upon verified site delivery'
    ]
  },
  'moving-services': {
    accentColor: '#0F172A',
    layoutStyle: 'card-modern',
    heroHeadline: 'Insured Relocation & Fleet Dispatch Packages',
    heroSubtitle: 'Safe, stress-free home and office relocations with live GPS tracking and Goods-In-Transit insurance.',
    badgeText: 'Goods-In-Transit Insured',
    ctaLabel: 'Book Relocation Fleet',
    highlights: [
      'Trained packing crew with heavy-duty bubble wrap and corner guards',
      'Sealed weatherproof haulage trucks with hydraulic tail-lifts',
      'Zero damage guarantee backed by institutional insurance'
    ]
  },
  'smart-home': {
    accentColor: '#0369A1',
    layoutStyle: 'card-modern',
    heroHeadline: 'Smart Automation & Solar Hybrid Integration',
    heroSubtitle: 'Elevate your property with biometric access, remote CCTV surveillance, and intelligent solar load balancing.',
    badgeText: 'Certified Smart Integrators',
    ctaLabel: 'Order Smart Package',
    highlights: [
      'Biometric fingerprint and smartphone remote door locking',
      'AI security cameras with perimeter motion tripwires and human recognition',
      'Intelligent inverter energy management saving up to 40% battery capacity'
    ]
  },
  'financing': {
    accentColor: '#047857',
    layoutStyle: 'card-modern',
    heroHeadline: 'Real Estate Financing & Installment Advisory',
    heroSubtitle: 'Navigate mortgage qualification, flexible developer milestone payments, and diaspora currency exchange safely.',
    badgeText: 'Accredited Financial Advisory',
    ctaLabel: 'Book Finance Session',
    highlights: [
      'Transparent interest rate and hidden fee audits on bank mortgages',
      'Structured 24 to 60-month direct developer payment plans',
      'Foreign exchange escrow safeguards for diaspora buyers'
    ]
  }
};

const enrichService = (rawService) => {
  const enrich = DEFAULT_SERVICE_ENRICHMENTS[rawService.id] || {
    accentColor: rawService.accent || '#1A3E26',
    layoutStyle: 'card-modern',
    heroHeadline: rawService.title,
    heroSubtitle: rawService.shortDesc,
    badgeText: rawService.badge || (rawService.kind === 'product' ? 'Verified Product' : 'Verified Service'),
    ctaLabel: rawService.kind === 'service' ? 'Reserve Consultation' : 'Inquire Now',
    highlights: [
      'Accredited verification and direct field operations',
      'Escrow backed transaction through institutional trustees',
      'Transparent pricing with zero hidden contractor markup'
    ],
    subscriptions: []
  };

  return {
    ...rawService,
    // By default all products and services are OFF ('disabled') until Super Admin turns them ON!
    status: rawService.status || 'disabled',
    accentColor: rawService.accentColor || enrich.accentColor,
    textColor: rawService.textColor || '#FFFFFF',
    subtitleColor: rawService.subtitleColor || 'rgba(255, 255, 255, 0.85)',
    badgeColor: rawService.badgeColor || '#D4AF37',
    layoutStyle: rawService.layoutStyle || enrich.layoutStyle,
    heroHeadline: rawService.heroHeadline || enrich.heroHeadline || rawService.title,
    heroSubtitle: rawService.heroSubtitle || enrich.heroSubtitle || rawService.shortDesc,
    badgeText: rawService.badgeText || enrich.badgeText || rawService.badge,
    ctaLabel: rawService.ctaLabel || enrich.ctaLabel,
    highlights: rawService.highlights || enrich.highlights,
    subscriptions: Array.isArray(rawService.subscriptions) ? rawService.subscriptions : []
  };
};

let hasSyncedServices = false;
export const getStoredServices = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SERVICES);
    const cached = data ? JSON.parse(data).map(enrichService) : SERVICES.map(enrichService);

    if (!hasSyncedServices) {
      hasSyncedServices = true;
      apiService.getServices().then(remote => {
        if (Array.isArray(remote) && remote.length > 0) {
          const enriched = remote.map(enrichService);
          localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(enriched));
          notifyServicesUpdated();
        }
      }).catch(() => {});
    }

    return cached;
  } catch (e) {
    return SERVICES.map(enrichService);
  }
};

// Super Admin Only: Add new Product or Service
export const addStoredService = (newService, adminName = 'Super Admin') => {
  try {
    const current = getStoredServices();
    const enriched = enrichService({
      ...newService,
      // Default to disabled (off) until turned on
      status: newService.status || 'disabled'
    });
    const updated = [...current, enriched];
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(updated));
    notifyServicesUpdated();
    addAdminLog(`Super Admin created new ${newService.kind || 'service'}: "${newService.title}" (${enriched.id})`, adminName);

    apiService.addService(enriched, getUser() || { username: adminName, role: 'admin' }).catch(err => {
      console.warn('Backend addService failed', err);
    });

    return updated;
  } catch (e) {
    return [];
  }
};

export const updateStoredService = (serviceId, updatedFields, adminName = 'Super Admin') => {
  try {
    const current = getStoredServices();
    let updatedTitle = serviceId;
    let fullTargetService = null;
    const updated = current.map(s => {
      if (s.id === serviceId) {
        updatedTitle = updatedFields.title || s.title;
        fullTargetService = {
          ...s,
          ...updatedFields,
          lastModified: 'Just now'
        };
        return fullTargetService;
      }
      return s;
    });
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(updated));
    notifyServicesUpdated();
    addAdminLog(`Updated ${fullTargetService?.kind || 'service'} "${updatedTitle}" (${serviceId})`, adminName);

    if (fullTargetService) {
      apiService.updateService(serviceId, fullTargetService, { username: adminName, role: 'admin' }).catch(err => {
        console.warn('Backend updateService failed', err);
      });
    }

    return updated;
  } catch (e) {
    return [];
  }
};

export const deleteStoredService = (serviceId, adminName = 'Super Admin') => {
  try {
    const current = getStoredServices();
    const target = current.find(s => s.id === serviceId);
    const updated = current.filter(s => s.id !== serviceId);
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(updated));
    notifyServicesUpdated();
    addAdminLog(`Super Admin deleted ${target?.kind || 'service'} "${target?.title || serviceId}"`, adminName);

    apiService.deleteService(serviceId, getUser() || { username: adminName, role: 'admin' }).catch(err => {
      console.warn('Backend deleteService failed', err);
    });

    return updated;
  } catch (e) {
    return [];
  }
};

export const updateServiceSubscription = (serviceId, planId, updatedPlan, adminName = 'Super Admin') => {
  try {
    const current = getStoredServices();
    let serviceTitle = serviceId;
    let fullTargetService = null;
    const updated = current.map(s => {
      if (s.id === serviceId) {
        serviceTitle = s.title;
        const existingPlans = s.subscriptions || [];
        const nextPlans = existingPlans.map(p => {
          if (p.id === planId) {
            return { ...p, ...updatedPlan };
          }
          return p;
        });
        fullTargetService = { ...s, subscriptions: nextPlans, lastModified: 'Just now' };
        return fullTargetService;
      }
      return s;
    });
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(updated));
    notifyServicesUpdated();
    addAdminLog(`Updated subscription plan "${updatedPlan.name || planId}" in "${serviceTitle}"`, adminName);

    if (fullTargetService) {
      apiService.updateService(serviceId, fullTargetService, { username: adminName, role: 'admin' }).catch(() => {});
    }

    return updated;
  } catch (e) {
    return [];
  }
};

export const addServiceSubscription = (serviceId, newPlan, adminName = 'Super Admin') => {
  try {
    const current = getStoredServices();
    let serviceTitle = serviceId;
    const planWithId = {
      id: newPlan.id || `plan-${Date.now()}`,
      name: newPlan.name || 'New Tier',
      badge: newPlan.badge || 'Standard',
      priceNgn: Number(newPlan.priceNgn) || 50000,
      priceUsd: Number(newPlan.priceUsd) || Math.round((Number(newPlan.priceNgn) || 50000) / 1600),
      billingPeriod: newPlan.billingPeriod || 'monthly',
      shortDesc: newPlan.shortDesc || 'Subscription plan description.',
      offerings: Array.isArray(newPlan.offerings) ? newPlan.offerings : ['Included feature'],
      active: newPlan.active !== false,
      highlighted: !!newPlan.highlighted
    };

    let fullTargetService = null;
    const updated = current.map(s => {
      if (s.id === serviceId) {
        serviceTitle = s.title;
        const existingPlans = s.subscriptions || [];
        fullTargetService = { ...s, subscriptions: [...existingPlans, planWithId], lastModified: 'Just now' };
        return fullTargetService;
      }
      return s;
    });
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(updated));
    notifyServicesUpdated();
    addAdminLog(`Added new subscription plan "${planWithId.name}" to "${serviceTitle}"`, adminName);

    if (fullTargetService) {
      apiService.updateService(serviceId, fullTargetService, { username: adminName, role: 'admin' }).catch(() => {});
    }

    return updated;
  } catch (e) {
    return [];
  }
};

export const deleteServiceSubscription = (serviceId, planId, adminName = 'Super Admin') => {
  try {
    const current = getStoredServices();
    let serviceTitle = serviceId;
    let deletedName = planId;
    let fullTargetService = null;
    const updated = current.map(s => {
      if (s.id === serviceId) {
        serviceTitle = s.title;
        const existingPlans = s.subscriptions || [];
        const filteredPlans = existingPlans.filter(p => {
          if (p.id === planId) {
            deletedName = p.name || planId;
            return false;
          }
          return true;
        });
        fullTargetService = { ...s, subscriptions: filteredPlans, lastModified: 'Just now' };
        return fullTargetService;
      }
      return s;
    });
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(updated));
    notifyServicesUpdated();
    addAdminLog(`Deleted subscription plan "${deletedName}" from "${serviceTitle}"`, adminName);

    if (fullTargetService) {
      apiService.updateService(serviceId, fullTargetService, { username: adminName, role: 'admin' }).catch(() => {});
    }

    return updated;
  } catch (e) {
    return [];
  }
};

export const toggleServiceSubscription = (serviceId, planId, adminName = 'Super Admin') => {
  try {
    const current = getStoredServices();
    let serviceTitle = serviceId;
    let nextState = true;
    let planName = planId;
    let fullTargetService = null;
    const updated = current.map(s => {
      if (s.id === serviceId) {
        serviceTitle = s.title;
        const existingPlans = s.subscriptions || [];
        const nextPlans = existingPlans.map(p => {
          if (p.id === planId) {
            nextState = !p.active;
            planName = p.name;
            return { ...p, active: nextState };
          }
          return p;
        });
        fullTargetService = { ...s, subscriptions: nextPlans, lastModified: 'Just now' };
        return fullTargetService;
      }
      return s;
    });
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(updated));
    notifyServicesUpdated();
    addAdminLog(`${nextState ? 'Activated' : 'Paused'} subscription "${planName}" in "${serviceTitle}"`, adminName);

    if (fullTargetService) {
      apiService.updateService(serviceId, fullTargetService, { username: adminName, role: 'admin' }).catch(() => {});
    }

    return updated;
  } catch (e) {
    return [];
  }
};

export const toggleServiceStatus = (serviceId, adminName = 'Super Admin') => {
  try {
    const current = getStoredServices();
    let serviceTitle = '';
    let nextStatus = 'disabled';
    const updated = current.map(s => {
      if (s.id === serviceId) {
        serviceTitle = s.title;
        nextStatus = s.status === 'disabled' ? 'active' : 'disabled';
        return {
          ...s,
          status: nextStatus
        };
      }
      return s;
    });
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(updated));
    notifyServicesUpdated();
    addAdminLog(`${nextStatus === 'disabled' ? 'Turned OFF' : 'Turned ON'} ${serviceTitle} (${serviceId})`, adminName);

    apiService.toggleService(serviceId, getUser() || { username: adminName, role: 'admin' }).catch(() => {});

    return updated;
  } catch (e) {
    return [];
  }
};

export const resetStoredServices = (adminName = 'Super Admin') => {
  try {
    const initialized = SERVICES.map(enrichService);
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(initialized));
    addAdminLog(`Reset catalog to factory defaults`, adminName);
    return initialized;
  } catch (e) {
    return SERVICES.map(enrichService);
  }
};

// ══════════════════════════════════════════════════════════════════════
// ADMIN AUDIT LOGS
// ══════════════════════════════════════════════════════════════════════

let hasSyncedAdminLogs = false;
export const getAdminLogs = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.ADMIN_LOGS);
    const cached = data ? JSON.parse(data) : [];

    if (!hasSyncedAdminLogs) {
      hasSyncedAdminLogs = true;
      apiService.getAdminAuditLogs(getUser()).then(remote => {
        if (Array.isArray(remote)) {
          localStorage.setItem(STORAGE_KEYS.ADMIN_LOGS, JSON.stringify(remote));
        }
      }).catch(() => {});
    }

    return cached;
  } catch (e) {
    return [];
  }
};

export const addAdminLog = (action, adminName = 'Super Admin') => {
  try {
    const current = getAdminLogs();
    const newLog = {
      id: `log-${Date.now()}`,
      action,
      time: 'Just now',
      admin: adminName || 'Super Admin'
    };
    const updated = [newLog, ...current.slice(0, 49)];
    localStorage.setItem(STORAGE_KEYS.ADMIN_LOGS, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return [];
  }
};
