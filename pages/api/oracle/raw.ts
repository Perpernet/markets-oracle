import { NextApiRequest, NextApiResponse } from 'next';
import { oracleRegistry, validateOracleRequest, validateOracleResponse } from '../../../utils/OracleRegistry';
import { initializeOracles } from '../../../utils/oracles';

// ===== INDUSTRY-STANDARD RAW ORACLE ENDPOINT =====

// Initialize oracles on first request
let oraclesInitialized = false;

function ensureOraclesInitialized() {
  if (!oraclesInitialized) {
    initializeOracles();
    oraclesInitialized = true;
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const startTime = Date.now();
  const requestId = `raw_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  console.log(`🔮 [${requestId}] Raw Oracle API called with method: ${req.method}`);

  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      oracle: '',
      query: '',
      data: null,
      cost: 0,
      timestamp: new Date().toISOString(),
      format: 'raw_json',
      processing_time: Date.now() - startTime,
      error: 'Method not allowed',
      errorType: 'method_not_allowed',
      metadata: {
        requestId,
        allowedMethods: ['POST'],
      },
    });
  }

  try {
    // Ensure oracles are initialized
    ensureOraclesInitialized();

    // Validate request body
    const validation = validateOracleRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        oracle: req.body?.oracle || '',
        query: req.body?.query || '',
        data: null,
        cost: 0,
        timestamp: new Date().toISOString(),
        format: 'raw_json',
        processing_time: Date.now() - startTime,
        error: `Invalid request: ${validation.errors.join(', ')}`,
        errorType: 'validation_error',
        metadata: {
          requestId,
          validationErrors: validation.errors,
          validationWarnings: validation.warnings,
        },
      });
    }

    const { oracle: oracleId, query, options = {}, userTier = 'basic' } = req.body;

    console.log(`🔮 [${requestId}] Processing oracle: ${oracleId}, query: "${query.substring(0, 100)}..."`);

    // Check if oracle exists
    const oracle = oracleRegistry.get(oracleId);
    if (!oracle) {
      const availableOracles = oracleRegistry.getAll().map(o => o.id);
      return res.status(400).json({
        success: false,
        oracle: oracleId,
        query,
        data: null,
        cost: 0,
        timestamp: new Date().toISOString(),
        format: 'raw_json',
        processing_time: Date.now() - startTime,
        error: `Oracle '${oracleId}' not found. Available oracles: ${availableOracles.join(', ')}`,
        errorType: 'oracle_not_found',
        metadata: {
          requestId,
          availableOracles,
        },
      });
    }

    // Check user tier restrictions
    if (userTier !== 'basic' && oracle.pricing.tier !== 'free') {
      return res.status(403).json({
        success: false,
        oracle: oracleId,
        query,
        data: null,
        cost: 0,
        timestamp: new Date().toISOString(),
        format: 'raw_json',
        processing_time: Date.now() - startTime,
        error: `Oracle '${oracleId}' requires ${oracle.pricing.tier} tier access`,
        errorType: 'tier_restriction',
        metadata: {
          requestId,
          requiredTier: oracle.pricing.tier,
          userTier,
        },
      });
    }

    // Execute oracle
    console.log(`🔮 [${requestId}] Executing oracle: ${oracle.name}`);
    const result = await oracleRegistry.execute(oracleId, query, options);

    const processingTime = Date.now() - startTime;

    // Prepare response
    const response = {
      success: result.success,
      oracle: oracleId,
      query,
      data: result.data,
      cost: result.metadata.cost,
      timestamp: result.metadata.timestamp,
      format: 'raw_json' as const,
      processing_time: processingTime,
      error: result.error?.message,
      errorType: result.error?.type,
      metadata: {
        requestId,
        oracleVersion: oracle.version,
        oracleName: oracle.name,
        processingTime: result.metadata.processingTime,
        tokensUsed: result.metadata.tokensUsed,
        cacheHit: result.metadata.cacheHit,
      },
    };

    // Validate response
    const responseValidation = validateOracleResponse(response);
    if (!responseValidation.valid) {
      console.warn(`⚠️ [${requestId}] Response validation warnings:`, responseValidation.warnings);
    }

    // Log success
    console.log(`✅ [${requestId}] Oracle execution completed in ${processingTime}ms`);

    return res.status(result.success ? 200 : 500).json(response);

  } catch (error) {
    const processingTime = Date.now() - startTime;
    
    console.error(`❌ [${requestId}] Oracle execution failed:`, error);

    return res.status(500).json({
      success: false,
      oracle: req.body?.oracle || '',
      query: req.body?.query || '',
      data: null,
      cost: 0,
      timestamp: new Date().toISOString(),
      format: 'raw_json',
      processing_time: processingTime,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
      errorType: 'internal_error',
      metadata: {
        requestId,
        errorStack: error instanceof Error ? error.stack : undefined,
      },
    });
  }
}