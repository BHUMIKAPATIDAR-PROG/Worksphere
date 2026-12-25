const { srvToStandardUri, isSrvDnsError } = require('../src/utils/mongoUri');

describe('mongodb+srv DNS-over-HTTPS fallback', () => {
  afterEach(() => { delete global.fetch; });
  test('builds a standard mongodb:// URI from SRV + TXT answers', async () => {
    global.fetch = jest.fn(async (url) => ({
      ok: true,
      json: async () => (/type=SRV/.test(url)
        ? { Answer: [{ type: 33, data: '0 0 27017 ac-1-shard-00-00.abc.mongodb.net.' }, { type: 33, data: '0 0 27017 ac-1-shard-00-01.abc.mongodb.net.' }] }
        : { Answer: [{ type: 16, data: '"authSource=admin&replicaSet=atlas-xyz-shard-0"' }] }),
    }));
    const out = await srvToStandardUri('mongodb+srv://user:pa55@cluster0.abc.mongodb.net/worksphere?retryWrites=true&w=majority');
    expect(out).toMatch(/^mongodb:\/\/user:pa55@ac-1-shard-00-00\.abc\.mongodb\.net:27017,ac-1-shard-00-01\.abc\.mongodb\.net:27017\/worksphere\?/);
    expect(out).toContain('authSource=admin');
    expect(out).toContain('replicaSet=atlas-xyz-shard-0');
    expect(out).toContain('tls=true');
    expect(out).toContain('retryWrites=true');
  });
  test('recognises SRV DNS failures only', () => {
    expect(isSrvDnsError({ message: 'querySrv ECONNREFUSED _mongodb._tcp.x' })).toBe(true);
    expect(isSrvDnsError({ message: 'Authentication failed' })).toBe(false);
  });
});
