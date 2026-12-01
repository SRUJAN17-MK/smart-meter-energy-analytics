# ==============================================================================
# classify_load.py: Python UDF for Apache Pig (Jython / Streaming EvalFunc)
# Classifies electric power demand (kW) into operational grid load tiers:
#   - LOW:    < 5.0 kW (Standard residential off-peak)
#   - MEDIUM: 5.0 kW to 25.0 kW (Commercial / evening peak residential)
#   - HIGH:   > 25.0 kW (Heavy commercial / industrial continuous load)
# ==============================================================================

try:
    from pig_util import outputSchema
except ImportError:
    # Standalone execution fallback decorator
    def outputSchema(schema_str):
        def decorator(func):
            return func
        return decorator

@outputSchema("load_category:chararray")
def classify_load(power_kw):
    """
    Evaluates power consumption and returns categorized operational load band.
    """
    if power_kw is None:
        return "UNKNOWN"
    try:
        val = float(power_kw)
        if val < 0.0:
            return "INVALID"
        elif val < 5.0:
            return "LOW"
        elif val <= 25.0:
            return "MEDIUM"
        else:
            return "HIGH"
    except (ValueError, TypeError):
        return "CORRUPT"

if __name__ == "__main__":
    # Test cases
    test_vals = [2.4, 14.8, 88.5, None, -5.0]
    print("Testing classify_load UDF:")
    for v in test_vals:
        print(f"Power: {v} kW -> Tier: {classify_load(v)}")
