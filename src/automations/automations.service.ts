import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Automation } from '../entities/automation.entity';
import { CreateAutomationDto } from './dto/create-automation.dto';
import { UpdateAutomationDto } from './dto/update-automation.dto';
import { PaginationDto, PaginatedResponse } from '../common/dto/pagination.dto';
import { PaginationService } from '../common/services/pagination.service';

@Injectable()
export class AutomationsService {
  constructor(
    @InjectRepository(Automation)
    private readonly automationRepository: Repository<Automation>,
  ) {}

  async create(createAutomationDto: CreateAutomationDto): Promise<Automation> {
    const automation = this.automationRepository.create(createAutomationDto);
    return await this.automationRepository.save(automation);
  }

  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponse<Automation>> {
    const query = this.automationRepository
      .createQueryBuilder('automation')
      .leftJoinAndSelect('automation.workspace', 'workspace');

    return await PaginationService.paginate(query, paginationDto);
  }

  async findByWorkspace(workspaceId: string): Promise<Automation[]> {
    return await this.automationRepository.find({
      where: { workspaceId },
    });
  }

  async findOne(id: string): Promise<Automation> {
    const automation = await this.automationRepository.findOne({
      where: { id },
      relations: ['workspace'],
    });

    if (!automation) {
      throw new NotFoundException(`Automation with ID ${id} not found`);
    }

    return automation;
  }

  async update(
    id: string,
    updateAutomationDto: UpdateAutomationDto,
  ): Promise<Automation> {
    const automation = await this.findOne(id);

    Object.assign(automation, updateAutomationDto);
    return await this.automationRepository.save(automation);
  }

  async remove(id: string): Promise<{ message: string }> {
    const automation = await this.findOne(id);
    await this.automationRepository.remove(automation);
    return { message: 'Automation deleted successfully' };
  }
}
