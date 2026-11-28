package com.pmh.platform.api;

import com.pmh.platform.domain.PlatformSnapshot;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface PlatformMapper {
    PlatformStatusResponse toResponse(PlatformSnapshot snapshot);
}
