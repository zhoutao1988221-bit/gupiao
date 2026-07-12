import { beforeEach, describe, expect, it, vi } from 'vitest';
import { strategiesApi } from '../strategies';

const { get, post, put, deleteRequest } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  deleteRequest: vi.fn(),
}));

vi.mock('../index', () => ({
  default: {
    get,
    post,
    put,
    delete: deleteRequest,
  },
}));

describe('strategiesApi', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    put.mockReset();
    deleteRequest.mockReset();
  });

  it('lists skills with camelCase response', async () => {
    get.mockResolvedValueOnce({
      data: {
        skills: [
          {
            name: 'test-skill',
            display_name: 'Test Skill',
            description: 'A test skill',
            instructions: 'Do something',
            category: 'trend',
            core_rules: [1, 2],
            required_tools: ['get_daily_history'],
            aliases: ['test'],
            enabled: false,
            source: 'builtin',
            entrypoint: '',
            user_invocable: true,
            default_active: true,
            default_router: false,
            default_priority: 50,
            market_regimes: ['trending_up'],
          },
        ],
        total: 1,
      },
    });

    const result = await strategiesApi.listSkills();
    expect(get).toHaveBeenCalledWith('/api/v1/strategies/skills');
    expect(result.total).toBe(1);
    expect(result.skills[0].displayName).toBe('Test Skill');
    expect(result.skills[0].coreRules).toEqual([1, 2]);
    expect(result.skills[0].defaultActive).toBe(true);
    expect(result.skills[0].defaultPriority).toBe(50);
    expect(result.skills[0].marketRegimes).toEqual(['trending_up']);
  });

  it('gets a single skill', async () => {
    get.mockResolvedValueOnce({
      data: {
        name: 'my-skill',
        display_name: 'My Skill',
        description: 'desc',
        instructions: 'inst',
        category: 'pattern',
        core_rules: [],
        required_tools: [],
        aliases: [],
        enabled: true,
        source: 'custom',
        entrypoint: '',
        user_invocable: true,
        default_active: false,
        default_router: false,
        default_priority: 100,
        market_regimes: [],
      },
    });

    const result = await strategiesApi.getSkill('my-skill');
    expect(get).toHaveBeenCalledWith('/api/v1/strategies/skills/my-skill');
    expect(result.name).toBe('my-skill');
    expect(result.source).toBe('custom');
  });

  it('creates a skill with snake_case payload', async () => {
    post.mockResolvedValueOnce({
      data: {
        name: 'new-skill',
        display_name: 'New Skill',
        description: 'desc',
        instructions: 'inst',
        category: 'trend',
        core_rules: [1],
        required_tools: ['tool1'],
        aliases: ['alias1'],
        enabled: false,
        source: 'custom',
        entrypoint: '',
        user_invocable: true,
        default_active: false,
        default_router: false,
        default_priority: 100,
        market_regimes: [],
      },
    });

    const result = await strategiesApi.createSkill({
      name: 'new-skill',
      displayName: 'New Skill',
      description: 'desc',
      instructions: 'inst',
      category: 'trend',
      coreRules: [1],
      requiredTools: ['tool1'],
      aliases: ['alias1'],
      defaultActive: false,
      defaultRouter: false,
      defaultPriority: 100,
      marketRegimes: [],
    });

    expect(post).toHaveBeenCalledWith('/api/v1/strategies/skills', {
      name: 'new-skill',
      display_name: 'New Skill',
      description: 'desc',
      instructions: 'inst',
      category: 'trend',
      core_rules: [1],
      required_tools: ['tool1'],
      aliases: ['alias1'],
      default_active: false,
      default_router: false,
      default_priority: 100,
      market_regimes: [],
    });
    expect(result.name).toBe('new-skill');
  });

  it('updates a skill with partial snake_case payload', async () => {
    put.mockResolvedValueOnce({
      data: {
        name: 'existing',
        display_name: 'Updated',
        description: 'desc',
        instructions: 'inst',
        category: 'trend',
        core_rules: [],
        required_tools: [],
        aliases: [],
        enabled: false,
        source: 'custom',
        entrypoint: '',
        user_invocable: true,
        default_active: true,
        default_router: false,
        default_priority: 50,
        market_regimes: [],
      },
    });

    const result = await strategiesApi.updateSkill('existing', {
      displayName: 'Updated',
      defaultPriority: 50,
    });

    expect(put).toHaveBeenCalledWith('/api/v1/strategies/skills/existing', {
      display_name: 'Updated',
      default_priority: 50,
    });
    expect(result.displayName).toBe('Updated');
    expect(result.defaultPriority).toBe(50);
  });

  it('deletes a skill', async () => {
    deleteRequest.mockResolvedValueOnce({ data: { deleted: true } });
    const result = await strategiesApi.deleteSkill('gone');
    expect(deleteRequest).toHaveBeenCalledWith('/api/v1/strategies/skills/gone');
    expect(result.deleted).toBe(true);
  });

  it('toggles a skill', async () => {
    post.mockResolvedValueOnce({
      data: {
        name: 'toggle-me',
        display_name: 'Toggle Me',
        description: 'desc',
        instructions: 'inst',
        category: 'trend',
        core_rules: [],
        required_tools: [],
        aliases: [],
        enabled: false,
        source: 'custom',
        entrypoint: '',
        user_invocable: true,
        default_active: true,
        default_router: false,
        default_priority: 100,
        market_regimes: [],
      },
    });
    const result = await strategiesApi.toggleSkill('toggle-me');
    expect(post).toHaveBeenCalledWith('/api/v1/strategies/skills/toggle-me/toggle');
    expect(result.defaultActive).toBe(true);
  });

  it('lists blueprints with camelCase response', async () => {
    get.mockResolvedValueOnce({
      data: {
        blueprints: [
          {
            region: 'us',
            title: 'US Blueprint',
            positioning: 'Focus on index trend',
            principles: ['principle 1'],
            dimensions: [
              { name: 'Trend', objective: 'Classify', checkpoints: ['cp1', 'cp2'] },
            ],
            action_framework: ['action 1'],
          },
        ],
        total: 1,
      },
    });

    const result = await strategiesApi.listBlueprints();
    expect(get).toHaveBeenCalledWith('/api/v1/strategies/blueprints');
    expect(result.total).toBe(1);
    expect(result.blueprints[0].actionFramework).toEqual(['action 1']);
    expect(result.blueprints[0].dimensions[0].checkpoints).toEqual(['cp1', 'cp2']);
  });

  it('updates a blueprint with snake_case payload', async () => {
    put.mockResolvedValueOnce({
      data: {
        region: 'us',
        title: 'Updated Title',
        positioning: 'Focus on index trend',
        principles: ['p1'],
        dimensions: [],
        action_framework: ['a1'],
      },
    });

    const result = await strategiesApi.updateBlueprint('us', {
      title: 'Updated Title',
    });

    expect(put).toHaveBeenCalledWith('/api/v1/strategies/blueprints/us', {
      title: 'Updated Title',
    });
    expect(result.title).toBe('Updated Title');
  });
});
