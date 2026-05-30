import { BetaAnalyticsDataClient } from '@google-analytics/data';

// Helper to instantiate the GA4 client dynamically based on .env credentials
function getGA4Client() {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;
  const propertyId = process.env.GA_PROPERTY_ID;

  if (!clientEmail || !privateKey || !propertyId) {
    return null;
  }

  // Clean the private key format (Vercel often strips or escapes newlines)
  const cleanPrivateKey = privateKey.replace(/\\n/g, '\n');

  try {
    return {
      client: new BetaAnalyticsDataClient({
        credentials: {
          client_email: clientEmail,
          private_key: cleanPrivateKey,
        },
      }),
      propertyId,
    };
  } catch (err) {
    console.error('[GA4 Client Initialization Error]', err);
    return null;
  }
}

/**
 * Fetches real production analytics data directly from Google's GA4 Reporting servers.
 * Falls back to null if credentials are not configured or on network timeout.
 */
export async function getGA4DashboardData(daysAgo: number = 7): Promise<any | null> {
  const gaSetup = getGA4Client();
  if (!gaSetup) return null;

  const { client, propertyId } = gaSetup;
  const dateRange = {
    startDate: `${daysAgo}daysAgo`,
    endDate: 'today',
  };

  try {
    // 1. Fetch Overview KPI Metrics
    const [overviewResponse] = await client.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [dateRange],
      metrics: [
        { name: 'sessions' },
        { name: 'activeUsers' },
        { name: 'screenPageViews' },
      ],
    });

    const rows = overviewResponse.rows || [];
    const totalSessions = Number(rows[0]?.metricValues?.[0]?.value || 0);
    const uniqueVisitors = Number(rows[0]?.metricValues?.[1]?.value || 0);
    const totalPageViews = Number(rows[0]?.metricValues?.[2]?.value || 0);

    // 2. Fetch Device Category Distribution
    const [deviceResponse] = await client.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [dateRange],
      dimensions: [{ name: 'deviceCategory' }],
      metrics: [{ name: 'sessions' }],
    });

    const deviceDistribution = (deviceResponse.rows || []).map(r => {
      const rawCat = r.dimensionValues?.[0]?.value || 'mobile';
      const name = rawCat === 'mobile' ? 'Mobile Phone' : rawCat === 'desktop' ? 'Desktop PC' : 'Tablet PC';
      return { name, value: Number(r.metricValues?.[0]?.value || 0) };
    });

    // 3. Fetch Traffic Referral Sources
    const [trafficResponse] = await client.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [dateRange],
      dimensions: [{ name: 'sessionSource' }],
      metrics: [{ name: 'sessions' }],
    });

    const trafficSources = (trafficResponse.rows || []).slice(0, 5).map(r => ({
      name: r.dimensionValues?.[0]?.value || 'Direct',
      value: Number(r.metricValues?.[0]?.value || 0),
    }));

    // 4. Fetch Operating System (OS) Distribution
    const [osResponse] = await client.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [dateRange],
      dimensions: [{ name: 'operatingSystem' }],
      metrics: [{ name: 'sessions' }],
    });

    const osDistribution = (osResponse.rows || []).slice(0, 4).map(r => ({
      name: r.dimensionValues?.[0]?.value || 'Unknown',
      value: Number(r.metricValues?.[0]?.value || 0),
    }));

    // 5. Fetch Gender Distribution (Real Google Signals data)
    const [genderResponse] = await client.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [dateRange],
      dimensions: [{ name: 'userGender' }],
      metrics: [{ name: 'activeUsers' }],
    });

    const genderDistribution = (genderResponse.rows || []).map(r => {
      const rawGender = r.dimensionValues?.[0]?.value || 'unknown';
      const name = rawGender.toLowerCase() === 'female' ? 'Perempuan' : rawGender.toLowerCase() === 'male' ? 'Laki-laki' : 'Anonim';
      return { name, value: Number(r.metricValues?.[0]?.value || 0) };
    });

    const genders = ['Perempuan', 'Laki-laki', 'Anonim'];
    genders.forEach(g => {
      if (!genderDistribution.some(x => x.name === g)) {
        genderDistribution.push({ name: g, value: 0 });
      }
    });

    // 6. Fetch Age Distribution Brackets
    const [ageResponse] = await client.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [dateRange],
      dimensions: [{ name: 'userAgeBracket' }],
      metrics: [{ name: 'activeUsers' }],
    });

    const ageDistribution = (ageResponse.rows || []).map(r => ({
      name: r.dimensionValues?.[0]?.value || 'Unknown',
      value: Number(r.metricValues?.[0]?.value || 0),
    }));

    const ageBrackets = ['18-24', '25-34', '35-44', '45+'];
    ageBrackets.forEach(b => {
      if (!ageDistribution.some(x => x.name.includes(b))) {
        ageDistribution.push({ name: b, value: 0 });
      }
    });

    // 7. Fetch Geolocation Cities Breakdown
    const [cityResponse] = await client.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [dateRange],
      dimensions: [{ name: 'city' }],
      metrics: [{ name: 'activeUsers' }],
    });

    const cityDistribution = (cityResponse.rows || []).map(r => ({
      name: r.dimensionValues?.[0]?.value || 'Unknown',
      value: Number(r.metricValues?.[0]?.value || 0),
    }));

    const targetCities = [
      'Surabaya', 'Sidoarjo', 'Gresik', 'Malang', 'Jakarta',
      'Bandung', 'Semarang', 'Yogyakarta', 'Medan', 'Makassar',
      'Bali', 'Lainnya'
    ];
    
    const regionalDistribution = targetCities.map(cityName => {
      if (cityName === 'Lainnya') {
        const otherSum = cityDistribution
          .filter(c => !targetCities.includes(c.name) && c.name !== 'Unknown')
          .reduce((sum, c) => sum + c.value, 0);
        return { name: 'Lainnya', value: otherSum };
      }
      const found = cityDistribution.find(c => c.name.toLowerCase() === cityName.toLowerCase());
      return { name: cityName, value: found ? found.value : 0 };
    });

    // 8. Fetch Daily/Weekly/Monthly Traffic Trends
    const trendDimension = daysAgo > 90 ? 'yearMonth' : daysAgo > 30 ? 'yearWeek' : 'date';
    const [trendResponse] = await client.runReport({
      property: `properties/${propertyId}`,
      dateRanges: [dateRange],
      dimensions: [{ name: trendDimension }],
      metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
      orderBys: [{ dimension: { dimensionName: trendDimension } }],
    });

    const dailyTrends = (trendResponse.rows || []).map(r => {
      const rawVal = r.dimensionValues?.[0]?.value || '';
      let label = rawVal;
      
      if (trendDimension === 'date' && rawVal.length === 8) {
        label = `${rawVal.substring(6, 8)}/${rawVal.substring(4, 6)}`;
      } else if (trendDimension === 'yearMonth' && rawVal.length === 6) {
        const monthNum = parseInt(rawVal.substring(4, 6));
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        label = `${months[monthNum - 1] || ''} ${rawVal.substring(2, 4)}`;
      } else if (trendDimension === 'yearWeek' && rawVal.length === 6) {
        label = `Mgg ${rawVal.substring(4, 6)}`;
      }

      return {
        label,
        uv: Number(r.metricValues?.[0]?.value || 0),
        pv: Number(r.metricValues?.[1]?.value || 0),
      };
    });

    return {
      overview: {
        totalSessions,
        uniqueVisitors,
        totalPageViews,
        conversionRate: 0, // Will be computed with local conversion statistics
      },
      deviceDistribution,
      trafficSources,
      osDistribution,
      ageDistribution,
      genderDistribution,
      regionalDistribution,
      dailyTrends,
    };
  } catch (err) {
    console.error('[GA4 Reporting API Fetch Error]', err);
    return null;
  }
}
