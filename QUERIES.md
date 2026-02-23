# Interesting Cypher queries for debugging

## Visualize CellSept:
MATCH (p:Product) where LOWER(p.medprodname)=~'.*cellc.*' with p MATCH (p)-[]-(pp:PharmaceuticalProduct)-[]-(s:Substance) with p,s,pp MATCH (s1:Substance)-[]-(s2:Substance) WHERE s1.seNSLid = s.seNSLid RETURN p,pp,s,s2 LIMIT 25

