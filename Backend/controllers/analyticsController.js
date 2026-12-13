import { store } from '../services/store.js';
import { DEFAULT_TIMEZONE, getBusinessDate, getMinutesOfDayInZone } from '../utils/timezone.js';

function formatMinutesAsTime(mins) {
  if (mins === null || mins === undefined || Number.isNaN(mins)) return null;
  const rounded = Math.round(mins);
  const h24 = Math.floor(rounded / 60) % 24;
  const m = rounded % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function getBucketLabel30Min(isoString, tz) {
  const mins = getMinutesOfDayInZone(isoString, tz);
  const bucketMins = Math.floor(mins / 30) * 30;
  return formatMinutesAsTime(bucketMins);
}

function getDateRangeBounds(rangeKey, tz) {
  const now = new Date();
  const endDate = getBusinessDate(now, tz);
  let days = 0;
  if (rangeKey === '7d') days = 6;
  else if (rangeKey === '30d') days = 29;
  const startObj = new Date(now.getTime() - days * 86400000);
  const startDate = getBusinessDate(startObj, tz);
  return { startDate, endDate };
}

function buildPlayerAnalyticsPayload(sessions, rangeDays, tz) {
  const completed = sessions.filter((s) => s.status === 'COMPLETED');
  const autoExpired = sessions.filter((s) => s.status === 'AUTO_EXPIRED');

  const uniqueDates = [...new Set(sessions.map((s) => String(s.business_date).slice(0, 10)))].sort();
  const totalDaysAttended = uniqueDates.length;
  const totalSessions = sessions.length;
  const totalRecordedMinutes = completed.reduce((sum, s) => sum + Number(s.duration_minutes || 0), 0);

  const arrivalMinutesList = sessions.map((s) => getMinutesOfDayInZone(s.arrival_time, tz));
  const avgArrivalMins =
    arrivalMinutesList.length > 0
      ? arrivalMinutesList.reduce((a, b) => a + b, 0) / arrivalMinutesList.length
      : null;

  const manualDepMinutesList = completed
    .filter((s) => s.actual_departure_time)
    .map((s) => getMinutesOfDayInZone(s.actual_departure_time, tz));
  const avgDepartureMins =
    manualDepMinutesList.length > 0
      ? manualDepMinutesList.reduce((a, b) => a + b, 0) / manualDepMinutesList.length
      : null;

  // Most common arrival 30-min bucket
  const arrivalBuckets = {};
  sessions.forEach((s) => {
    const label = getBucketLabel30Min(s.arrival_time, tz);
    arrivalBuckets[label] = (arrivalBuckets[label] || 0) + 1;
  });
  const mostCommonArrivalEntry = Object.entries(arrivalBuckets).sort((a, b) => b[1] - a[1])[0] || null;

  // Daily aggregation
  const byDate = {};
  sessions.forEach((s) => {
    const d = String(s.business_date).slice(0, 10);
    if (!byDate[d]) {
      byDate[d] = { date: d, sessions: 0, durationMinutes: 0, completedSessions: 0, autoExpiredSessions: 0 };
    }
    byDate[d].sessions += 1;
    if (s.status === 'COMPLETED') {
      byDate[d].durationMinutes += Number(s.duration_minutes || 0);
      byDate[d].completedSessions += 1;
    } else if (s.status === 'AUTO_EXPIRED') {
      byDate[d].autoExpiredSessions += 1;
    }
  });

  const temporaryDepartures = Object.values(byDate).reduce(
    (sum, d) => sum + Math.max(0, d.sessions - 1),
    0
  );

  // Charts
  const dailyTrend = Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));

  const arrivalDistributionMap = {};
  const departureDistributionMap = {};
  sessions.forEach((s) => {
    const ab = getBucketLabel30Min(s.arrival_time, tz);
    arrivalDistributionMap[ab] = (arrivalDistributionMap[ab] || 0) + 1;
    if (s.status === 'COMPLETED' && s.actual_departure_time) {
      const db = getBucketLabel30Min(s.actual_departure_time, tz);
      departureDistributionMap[db] = (departureDistributionMap[db] || 0) + 1;
    }
  });

  const arrivalDistribution = Object.entries(arrivalDistributionMap).map(([timeSlot, count]) => ({
    timeSlot,
    count,
  }));
  const departureDistribution = Object.entries(departureDistributionMap).map(([timeSlot, count]) => ({
    timeSlot,
    count,
  }));

  // Session count per day distribution
  const sessionBucketCounts = { '1 Session': 0, '2 Sessions': 0, '3 Sessions': 0, '4+ Sessions': 0 };
  Object.values(byDate).forEach((d) => {
    if (d.sessions === 1) sessionBucketCounts['1 Session'] += 1;
    else if (d.sessions === 2) sessionBucketCounts['2 Sessions'] += 1;
    else if (d.sessions === 3) sessionBucketCounts['3 Sessions'] += 1;
    else if (d.sessions >= 4) sessionBucketCounts['4+ Sessions'] += 1;
  });
  const sessionCountAnalysis = Object.entries(sessionBucketCounts).map(([label, days]) => ({
    label,
    days,
  }));

  // Weekly comparison (Current 7 days vs Previous 7 days)
  const now = new Date();
  const currentWeekStart = getBusinessDate(new Date(now.getTime() - 6 * 86400000), tz);
  const prevWeekStart = getBusinessDate(new Date(now.getTime() - 13 * 86400000), tz);
  const prevWeekEnd = getBusinessDate(new Date(now.getTime() - 7 * 86400000), tz);

  const curWeekSessions = sessions.filter((s) => String(s.business_date).slice(0, 10) >= currentWeekStart);
  const prevWeekSessions = sessions.filter((s) => {
    const bd = String(s.business_date).slice(0, 10);
    return bd >= prevWeekStart && bd <= prevWeekEnd;
  });

  const weeklyComparison = [
    {
      period: 'Previous 7 Days',
      daysAttended: new Set(prevWeekSessions.map((s) => String(s.business_date).slice(0, 10))).size,
      sessions: prevWeekSessions.length,
      durationHours: Number(
        (
          prevWeekSessions
            .filter((s) => s.status === 'COMPLETED')
            .reduce((sum, s) => sum + Number(s.duration_minutes || 0), 0) / 60
        ).toFixed(1)
      ),
    },
    {
      period: 'Current 7 Days',
      daysAttended: new Set(curWeekSessions.map((s) => String(s.business_date).slice(0, 10))).size,
      sessions: curWeekSessions.length,
      durationHours: Number(
        (
          curWeekSessions
            .filter((s) => s.status === 'COMPLETED')
            .reduce((sum, s) => sum + Number(s.duration_minutes || 0), 0) / 60
        ).toFixed(1)
      ),
    },
  ];

  const consistencyPct =
    rangeDays > 0 ? Math.min(100, Math.round((totalDaysAttended / rangeDays) * 100)) : 0;

  return {
    summary: {
      totalDaysAttended,
      totalSessions,
      totalRecordedMinutes,
      averageArrivalTime: formatMinutesAsTime(avgArrivalMins),
      averageDepartureTime: formatMinutesAsTime(avgDepartureMins),
      averageDurationPerAttendedDayMinutes:
        totalDaysAttended > 0 ? Math.round(totalRecordedMinutes / totalDaysAttended) : 0,
      mostCommonArrivalTime: mostCommonArrivalEntry ? mostCommonArrivalEntry[0] : null,
      attendanceConsistencyPercent: consistencyPct,
      temporaryDepartures,
      autoExpiredSessions: autoExpired.length,
    },
    charts: {
      dailyTrend,
      arrivalDistribution,
      departureDistribution,
      dailyDuration: dailyTrend,
      weeklyComparison,
      sessionCountAnalysis,
    },
    history: sessions,
  };
}

export async function getOverallAnalytics(req, res) {
  try {
    const range = req.query.range || '7d';
    const settings = await store.getSystemSettings();
    const tz = settings.timezone || DEFAULT_TIMEZONE;
    const { startDate, endDate } = getDateRangeBounds(range, tz);

    const sessions = await store.listSessions({ startDate, endDate });
    const isDemoDataIncluded = sessions.some((s) => s.is_demo_seed);

    // A. Daily Arrival Analysis (30-min slots)
    const arrivalSlotCounts = {};
    // D. Arrival and Departure Distribution
    const combinedSlots = {};
    // B & C. Daily Trend & Duration
    const dailyMap = {};
    // E. Session Count per player-day
    const playerDayCounts = {};

    sessions.forEach((s) => {
      const bDate = String(s.business_date).slice(0, 10);
      const arrSlot = getBucketLabel30Min(s.arrival_time, tz);
      arrivalSlotCounts[arrSlot] = (arrivalSlotCounts[arrSlot] || 0) + 1;

      if (!combinedSlots[arrSlot]) combinedSlots[arrSlot] = { timeSlot: arrSlot, arrivals: 0, departures: 0 };
      combinedSlots[arrSlot].arrivals += 1;

      if (s.status === 'COMPLETED' && s.actual_departure_time) {
        const depSlot = getBucketLabel30Min(s.actual_departure_time, tz);
        if (!combinedSlots[depSlot]) combinedSlots[depSlot] = { timeSlot: depSlot, arrivals: 0, departures: 0 };
        combinedSlots[depSlot].departures += 1;
      }

      if (!dailyMap[bDate]) {
        dailyMap[bDate] = {
          date: bDate,
          uniquePlayerIds: new Set(),
          totalSessions: 0,
          totalRecordedMinutes: 0,
          autoExpiredCount: 0,
        };
      }
      dailyMap[bDate].uniquePlayerIds.add(s.user_id);
      dailyMap[bDate].totalSessions += 1;
      if (s.status === 'COMPLETED') {
        dailyMap[bDate].totalRecordedMinutes += Number(s.duration_minutes || 0);
      } else if (s.status === 'AUTO_EXPIRED') {
        dailyMap[bDate].autoExpiredCount += 1;
      }

      const pdKey = `${bDate}:${s.user_id}`;
      playerDayCounts[pdKey] = (playerDayCounts[pdKey] || 0) + 1;
    });

    const dailyArrivalAnalysis = Object.entries(arrivalSlotCounts).map(([timeSlot, players]) => ({
      timeSlot,
      players,
    }));

    const dailyTrend = Object.values(dailyMap)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({
        date: d.date,
        uniquePlayers: d.uniquePlayerIds.size,
        totalSessions: d.totalSessions,
        totalRecordedMinutes: d.totalRecordedMinutes,
        totalRecordedHours: Number((d.totalRecordedMinutes / 60).toFixed(2)),
        autoExpiredCount: d.autoExpiredCount,
      }));

    const arrivalDepartureDistribution = Object.values(combinedSlots);

    const sessionDist = { '1 Session': 0, '2 Sessions': 0, '3 Sessions': 0, '4+ Sessions': 0 };
    Object.values(playerDayCounts).forEach((cnt) => {
      if (cnt === 1) sessionDist['1 Session'] += 1;
      else if (cnt === 2) sessionDist['2 Sessions'] += 1;
      else if (cnt === 3) sessionDist['3 Sessions'] += 1;
      else sessionDist['4+ Sessions'] += 1;
    });
    const sessionAnalysis = Object.entries(sessionDist).map(([category, count]) => ({
      category,
      count,
    }));

    const completedSessions = sessions.filter((s) => s.status === 'COMPLETED');
    const totalMinutes = completedSessions.reduce((sum, s) => sum + Number(s.duration_minutes || 0), 0);

    return res.json({
      success: true,
      message: 'Overall attendance analytics retrieved.',
      data: {
        range,
        startDate,
        endDate,
        timezone: tz,
        containsDemoSeedData: isDemoDataIncluded,
        summary: {
          totalSessions: sessions.length,
          uniquePlayersAttended: new Set(sessions.map((s) => s.user_id)).size,
          completedSessions: completedSessions.length,
          autoExpiredSessions: sessions.filter((s) => s.status === 'AUTO_EXPIRED').length,
          totalRecordedMinutes: totalMinutes,
        },
        charts: {
          dailyArrivalAnalysis,
          dailyTrend,
          durationAnalysis: dailyTrend,
          arrivalDepartureDistribution,
          sessionAnalysis,
        },
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to compute analytics: ' + err.message });
  }
}

export async function getPlayerAnalytics(req, res) {
  try {
    const requestedId = req.params.playerId ? Number(req.params.playerId) : req.user.id;
    if (!req.user.is_admin && Number(requestedId) !== Number(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'You are only permitted to view your own personal attendance analytics.',
      });
    }

    const player = await store.getUserById(requestedId);
    if (!player || player.status === 'REMOVED') {
      return res.status(404).json({ success: false, message: 'Player not found.' });
    }

    const range = req.query.range || '30d';
    const settings = await store.getSystemSettings();
    const tz = settings.timezone || DEFAULT_TIMEZONE;
    const { startDate, endDate } = getDateRangeBounds(range, tz);
    const rangeDays = range === 'today' ? 1 : range === '7d' ? 7 : 30;

    const sessions = await store.listSessions({
      userId: requestedId,
      startDate,
      endDate,
    });

    const analytics = buildPlayerAnalyticsPayload(sessions, rangeDays, tz);
    const { password_hash, ...safePlayer } = player;

    return res.json({
      success: true,
      message: 'Individual player analytics retrieved.',
      data: {
        player: {
          ...safePlayer,
          is_admin: Boolean(player.is_admin),
          is_player: Boolean(player.is_player),
        },
        range,
        startDate,
        endDate,
        timezone: tz,
        ...analytics,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load player analytics: ' + err.message });
  }
}

export async function getMyInsights(req, res) {
  try {
    const settings = await store.getSystemSettings();
    const tz = settings.timezone || DEFAULT_TIMEZONE;
    const sessions = await store.listSessions({ userId: req.user.id });

    const uniqueDays = new Set(sessions.map((s) => String(s.business_date).slice(0, 10))).size;
    const minDaysRequired = 3;

    if (uniqueDays < minDaysRequired) {
      return res.json({
        success: true,
        message: 'Insufficient attendance history for pattern estimates.',
        data: {
          sufficientData: false,
          attendedDaysCount: uniqueDays,
          minimumDaysRequired: minDaysRequired,
          disclaimer:
            'Estimates require at least 3 distinct attended days of verified attendance records. Continue recording arrivals and departures to unlock personal pattern estimates.',
        },
      });
    }

    const analytics = buildPlayerAnalyticsPayload(sessions, 30, tz);
    const arrivalMinutesList = sessions.map((s) => getMinutesOfDayInZone(s.arrival_time, tz));
    const sorted = [...arrivalMinutesList].sort((a, b) => a - b);
    const p25 = sorted[Math.floor(sorted.length * 0.25)];
    const p75 = sorted[Math.floor(sorted.length * 0.75)];

    return res.json({
      success: true,
      message: 'Personal attendance pattern estimates computed.',
      data: {
        sufficientData: true,
        attendedDaysCount: uniqueDays,
        minimumDaysRequired: minDaysRequired,
        isEstimate: true,
        disclaimer:
          'All insights below are statistical estimates derived from your past verified ground attendance records. They indicate historical patterns, not guaranteed future arrivals or match playing time.',
        estimates: {
          mostCommonArrivalTime: analytics.summary.mostCommonArrivalTime,
          averageArrivalTime: analytics.summary.averageArrivalTime,
          estimatedArrivalWindow: `${formatMinutesAsTime(p25)} – ${formatMinutesAsTime(p75)}`,
          averageGroundDurationMinutes: analytics.summary.averageDurationPerAttendedDayMinutes,
          weeklyConsistencyPercent: analytics.summary.attendanceConsistencyPercent,
        },
        charts: analytics.charts,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to compute personal insights: ' + err.message });
  }
}
