package org.bdt.grid.udf;

import java.io.IOException;
import org.apache.pig.EvalFunc;
import org.apache.pig.data.Tuple;
import org.apache.pig.data.DataType;
import org.apache.pig.impl.logicalLayer.schema.Schema;

/**
 * ClassifyLoad: Apache Pig Java EvalFunc UDF.
 * Categorizes power demand into LOW, MEDIUM, or HIGH grid tiers.
 * 
 * Usage in Pig Latin:
 *   REGISTER 'udf/grid-udf.jar';
 *   DEFINE ClassifyLoad org.bdt.grid.udf.ClassifyLoad();
 *   classified = FOREACH clean_data GENERATE meter_id, power_kw, ClassifyLoad(power_kw);
 */
public class ClassifyLoad extends EvalFunc<String> {

    @Override
    public String exec(Tuple input) throws IOException {
        if (input == null || input.size() == 0 || input.get(0) == null) {
            return "UNKNOWN";
        }
        try {
            Object obj = input.get(0);
            double powerKw = ((Number) obj).doubleValue();
            
            if (powerKw < 0.0) {
                return "INVALID";
            } else if (powerKw < 5.0) {
                return "LOW";
            } else if (powerKw <= 25.0) {
                return "MEDIUM";
            } else {
                return "HIGH";
            }
        } catch (Exception e) {
            return "CORRUPT";
        }
    }

    @Override
    public Schema outputSchema(Schema input) {
        return new Schema(new Schema.FieldSchema("load_category", DataType.CHARARRAY));
    }
}
