import { useState, useEffect } from 'react';
import { supabase, MissingPerson, MatchResult } from '../lib/supabase';
import { MapPin, Calendar, User, AlertCircle, CheckCircle } from 'lucide-react';

export default function Dashboard() {
  const [missingPersons, setMissingPersons] = useState<MissingPerson[]>([]);
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [activeTab, setActiveTab] = useState<'missing' | 'matches'>('missing');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'missing' | 'found'>('all');

  useEffect(() => {
    loadData();
  }, [filter]);

  const loadData = async () => {
    setLoading(true);

    let query = supabase.from('missing_persons').select('*').order('reported_at', { ascending: false });

    if (filter !== 'all') {
      query = query.eq('status', filter);
    }

    const { data: persons } = await query;

    const { data: matches } = await supabase
      .from('match_results')
      .select(`
        *,
        missing_persons(*)
      `)
      .order('matched_at', { ascending: false })
      .limit(20);

    if (persons) setMissingPersons(persons);
    if (matches) setMatchResults(matches);

    setLoading(false);
  };

  const updateStatus = async (id: string, status: 'missing' | 'found' | 'closed') => {
    await supabase
      .from('missing_persons')
      .update({ status })
      .eq('id', id);

    loadData();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">Dashboard</h2>

        <div className="bg-white shadow-md rounded-lg p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-red-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-red-600 font-semibold">Missing</p>
                  <p className="text-3xl font-bold text-red-700">
                    {missingPersons.filter((p) => p.status === 'missing').length}
                  </p>
                </div>
                <AlertCircle className="text-red-600" size={40} />
              </div>
            </div>

            <div className="bg-green-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-600 font-semibold">Found</p>
                  <p className="text-3xl font-bold text-green-700">
                    {missingPersons.filter((p) => p.status === 'found').length}
                  </p>
                </div>
                <CheckCircle className="text-green-600" size={40} />
              </div>
            </div>

            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-600 font-semibold">Total Matches</p>
                  <p className="text-3xl font-bold text-blue-700">{matchResults.length}</p>
                </div>
                <User className="text-blue-600" size={40} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-4 mb-4">
          <button
            onClick={() => setActiveTab('missing')}
            className={`px-6 py-2 rounded-lg font-semibold transition ${
              activeTab === 'missing'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Missing Persons
          </button>
          <button
            onClick={() => setActiveTab('matches')}
            className={`px-6 py-2 rounded-lg font-semibold transition ${
              activeTab === 'matches'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Match Results
          </button>
        </div>

        {activeTab === 'missing' && (
          <div className="mb-4">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as 'all' | 'missing' | 'found')}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="missing">Missing Only</option>
              <option value="found">Found Only</option>
            </select>
          </div>
        )}
      </div>

      {activeTab === 'missing' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {missingPersons.length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-500">
              No missing persons reported yet
            </div>
          ) : (
            missingPersons.map((person) => (
              <div key={person.id} className="bg-white shadow-md rounded-lg overflow-hidden hover:shadow-xl transition">
                <img
                  src={person.image_url}
                  alt={person.name}
                  className="w-full h-64 object-cover"
                />
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xl font-bold text-gray-800">{person.name}</h3>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        person.status === 'missing'
                          ? 'bg-red-100 text-red-800'
                          : person.status === 'found'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {person.status.toUpperCase()}
                    </span>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <User size={16} />
                      <span>
                        {person.age} years, {person.gender}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <MapPin size={16} />
                      <span>{person.last_seen_location}</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Calendar size={16} />
                      <span>Reported: {formatDate(person.reported_at)}</span>
                    </div>
                  </div>

                  {person.description && (
                    <p className="text-sm text-gray-600 mb-4 line-clamp-3">{person.description}</p>
                  )}

                  {person.status === 'missing' && (
                    <button
                      onClick={() => updateStatus(person.id, 'found')}
                      className="w-full bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-700 transition"
                    >
                      Mark as Found
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'matches' && (
        <div className="space-y-4">
          {matchResults.length === 0 ? (
            <div className="text-center py-12 text-gray-500 bg-white rounded-lg shadow-md">
              No matches found yet
            </div>
          ) : (
            matchResults.map((match) => (
              <div
                key={match.id}
                className="bg-white shadow-md rounded-lg p-6 hover:shadow-lg transition"
              >
                {match.missing_persons && (
                  <div className="flex gap-6">
                    <img
                      src={match.missing_persons.image_url}
                      alt={match.missing_persons.name}
                      className="w-32 h-32 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-xl font-bold text-gray-800">
                          {match.missing_persons.name}
                        </h4>
                        <span
                          className={`px-4 py-2 rounded-full text-sm font-bold ${
                            match.similarity_score >= 70
                              ? 'bg-green-100 text-green-800'
                              : match.similarity_score >= 50
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-orange-100 text-orange-800'
                          }`}
                        >
                          {match.similarity_score}% Match
                        </span>
                      </div>

                      <div className="space-y-1 mb-3">
                        <p className="text-sm text-gray-600">
                          {match.missing_persons.age} years, {match.missing_persons.gender}
                        </p>
                        <p className="text-sm text-gray-600">
                          Last seen: {match.missing_persons.last_seen_location}
                        </p>
                        <p className="text-sm text-gray-500">
                          Matched on: {formatDate(match.matched_at)}
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                            match.status === 'confirmed'
                              ? 'bg-green-100 text-green-800'
                              : match.status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {match.status.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
